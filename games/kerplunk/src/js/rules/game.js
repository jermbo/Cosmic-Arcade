// The Game: what the three games of Kerplunk share. A well of cells, a tray of pieces, a bag of
// power-ups, a score, and the steps of a clear. No DOM here, so the rules also run in Node.
//
// Each game is a class of its own that builds on this one:
//   colors/colors-game.js   Kersplat: match colors
//   lines/lines-game.js     Kerblam: fill rows and columns (and lines/puzzle-game.js)
//   rise/rise-game.js       Kerfloat: steer floating pieces
//
// Each class gives the game its own version of these:
//   rules            the key of the game: 'colors', 'lines' or 'rise' (see modes.js)
//   makePiece()      a new piece for the tray
//   canPlace(piece)  true when the piece fits somewhere
//   findClears()     what clears now: { groups, blast }, or null when the board is still
//   closeGaps()      moves blocks after a clear, and returns the moves
//   payFor(clear)    the points and Plunks of a clear
//   secondWindCells()  the cells that "Keep going" clears
//
// The well is one flat list of cells: index = row * cols + column. Row 0 is the ceiling.
// A cell holds a block { id, color } or null when it is empty. In Kerblam a block can have hasGem,
// and in Kerfloat isBomb.

import { REROLL_COST, REROLL_STEP } from '../shop/prices.js';
import { MAX_COLORS } from './game-settings.js';
import { makeRng } from './random.js';
import { pieceSize } from './pieces.js';
import { isAllClear } from './scoring.js';

export const BAG_SIZE = 3;
const DANGER_ROWS = 3; // a column with fewer than this many free rows is in danger
const MISC_SEED_MIX = 0x9e3779b9; // makes a second seed from the first one

export class Game {
	/** @param {{ size: { cols: number, rows: number }, slotCount: number, seed: number, bagSize?: number }} options */
	constructor({ size, slotCount, seed, bagSize = BAG_SIZE }) {
		this.cols = size.cols;
		this.rows = size.rows;
		this.grid = new Array(this.cols * this.rows).fill(null);

		// Two random sources. `rng` deals only the pieces, so the same seed deals the same pieces in the
		// same order. `rngMisc` is for the power-ups and the bot.
		this.rng = makeRng(seed);
		this.rngMisc = makeRng((seed ^ MISC_SEED_MIX) >>> 0);

		this.nextId = 1; // every block and piece gets its own id
		this.tick = 0; // counts the changes to the board
		this.turn = 0;
		this.score = 0;
		this.glints = 0; // earned this run, warm-up included (the page keeps the wallet)
		this.stats = { cleared: 0, bestChain: 0, bestLines: 0, bestCombo: 0, earned: 0, used: 0, turns: 0 };

		this.bagSize = bagSize;
		this.bag = []; // power-ups waiting to be used
		this.lastPower = null;
		this.pendingBlast = null; // a Blast that the next resolveStep clears

		this.rerolls = 0;
		this.extensionUsed = false; // the extra time bought in Timed
		this.secondWindUsed = false;

		this.pieces = new Array(slotCount).fill(null); // each class fills its tray when it is ready
	}

	/** How many colors are in play now. */
	get colors() {
		return MAX_COLORS;
	}

	// ---- cells ----

	/** The cell index of column x, row y. */
	index(x, y) {
		return y * this.cols + x;
	}

	/** The column of a cell index. */
	columnOf(index) {
		return index % this.cols;
	}

	/** The row of a cell index. */
	rowOf(index) {
		return Math.floor(index / this.cols);
	}

	/** The block at column x, row y, or null. */
	get(x, y) {
		return this.grid[this.index(x, y)];
	}

	/** How far down the stack of a column reaches, in rows. */
	height(x) {
		for (let y = this.rows - 1; y >= 0; y--) if (this.get(x, y)) return y + 1;
		return 0;
	}

	/** How many rows past the danger line this column is stacked. 0 when it is safe. */
	dangerOf(x) {
		return Math.max(0, this.height(x) - (this.rows - DANGER_ROWS));
	}

	blockCount() {
		return this.grid.filter(Boolean).length;
	}

	// ---- blocks and pieces ----

	/** marks are what makes a block special: { hasGem } or { isBomb }. */
	makeBlock(color, marks = {}) {
		return { id: this.nextId++, color, ...marks };
	}

	randomColor() {
		return Math.floor(this.rng() * this.colors);
	}

	/** A new piece in one color. shape is a list of [dx, dy]. */
	pieceOf(shape, color = this.randomColor()) {
		const cells = shape.map(([dx, dy]) => ({ dx, dy, color }));
		return { id: this.nextId++, cells, ...pieceSize(cells) };
	}

	/**
	 * Turns the cells of a piece into blocks of the board, and counts the turn. spots are [{ cell, x, y }].
	 * Returns the new blocks with their cells: [{ block, x, y, dx, dy }].
	 */
	putBlocks(spots) {
		this.tick++;
		this.turn++;
		this.stats.turns++;
		return spots.map(({ cell, x, y }) => {
			const { dx, dy, color, ...marks } = cell;
			const block = this.makeBlock(color, marks);
			this.grid[this.index(x, y)] = block;
			return { block, x, y, dx, dy };
		});
	}

	// ---- the tray ----

	/** True if some piece in the tray fits somewhere. */
	hasMove() {
		return this.pieces.some((piece) => piece && this.canPlace(piece));
	}

	/**
	 * A used slot stays empty while another slot has a piece. When every slot is used,
	 * every slot gets a new piece at the same time. Returns the slots that got a piece.
	 */
	refillTray() {
		if (this.pieces.some(Boolean)) return [];
		this.pieces = this.pieces.map(() => this.makePiece());
		return this.pieces.map((_, slot) => slot);
	}

	/** What the next reroll costs. Each reroll in a game costs REROLL_STEP more. */
	get rerollCost() {
		return REROLL_COST + REROLL_STEP * this.rerolls;
	}

	/** Swaps each piece in the tray for a new one. An empty slot stays empty. The caller takes the Plunks. */
	reroll() {
		this.rerolls++;
		this.pieces = this.pieces.map((piece) => (piece ? this.makePiece() : piece));
	}

	// ---- clearing ----

	/**
	 * Runs one step of a clear: it empties the cells that clear now, moves the blocks that are left, and pays.
	 * chain is 1 for the first step of a turn. Returns what happened, or null when the board is still.
	 */
	resolveStep(chain = 1) {
		const clears = this.findClears();
		this.pendingBlast = null;
		if (!clears) return null;

		this.tick++;
		const { groups, blast } = clears;
		const blocksBefore = this.blockCount();
		const cleared = this.emptyCells([...groups.flatMap((group) => [...group.cells]), ...(blast?.cells ?? [])]);
		const falls = this.closeGaps(clears);
		const allClear = isAllClear(blocksBefore, this.blockCount() === 0);
		const pay = this.payFor({ ...clears, chain, cleared, allClear });

		this.glints += pay.glints;
		this.score += pay.points;
		this.stats.cleared += cleared.length;
		return { chain, groups, blast, cleared, falls, allClear, ...pay };
	}

	/** Empties these cells. A cell can be listed twice. Returns the cleared cells: [{ idx, x, y, block }]. */
	emptyCells(indexes) {
		const cleared = [...new Set(indexes)].map((idx) => ({ idx, x: this.columnOf(idx), y: this.rowOf(idx), block: this.grid[idx] }));
		for (const { idx } of cleared) this.grid[idx] = null;
		return cleared;
	}

	// ---- the bag ----

	/** Puts an earned power-up in the bag. pickKind() gives the next one. A full bag loses it. Returns { kind, lost }. */
	earnPower(pickKind) {
		if (this.bag.length >= this.bagSize) return { kind: null, lost: true };
		const kind = pickKind();
		this.bag.push(kind);
		this.stats.earned++;
		return { kind, lost: false };
	}

	/** Takes one power-up of this kind out of the bag. Returns false when the bag has none. */
	takeFromBag(kind) {
		const at = this.bag.indexOf(kind);
		if (at < 0) return false;
		this.bag.splice(at, 1);
		this.stats.used++;
		return true;
	}

	// ---- the end of a game ----

	/** True when the player may still buy the second wind ("Keep going"): once per game, and the well has blocks. */
	get canSecondWind() {
		return !this.secondWindUsed && this.grid.some(Boolean);
	}

	/** Clears a part of the board, so the game can go on. Returns the cleared cells, or null when it cannot be used. */
	useSecondWind() {
		if (!this.canSecondWind) return null;
		this.secondWindUsed = true;
		this.tick++;
		return this.emptyCells(this.secondWindCells());
	}
}
