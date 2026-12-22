// The rules of Lines (the player knows it as Kerblam): put a piece on any open spot, and fill a row or a column to clear it.
// Blocks never move, pieces never turn, and color does not matter.
//
// It is a Game (see ../game.js) with its own way to place, clear and earn. The page and the view
// use the same calls for both.

import { Game } from '../game.js';
import { MAX_COLORS } from '../game-settings.js';
import { pieceSize } from '../pieces.js';
import { isAllClear } from '../scoring.js';
import { pointsForLines, glintsForLines, comboMultiplier, PLACED_BLOCK_POINTS } from '../line-scoring.js';
import { putInBag } from '../weighted-powers.js';
import { turnedCells, isSameShape } from '../shapes/shape-set.js';
import { LINES_SHAPES } from './lines-shapes.js';

const BOARD_SIZE = 8;
const TRAY_PIECES = 3;
export const REWARD_LINES = 2; // lines cleared with one piece that earn a power-up
export const REWARD_COMBO = 3; // the combo earns a power-up at 3, 6, 9 and so on
export const COMBO_TRIES = 3; // the combo ends after this many pieces in a row with no clear
const GEM_CHANCE = 1 / 6; // how many of the new pieces carry a gem
export const GEM_GLINTS = 2;
const KIND_FROM_BLOCKS = 32; // with this many blocks on the board, a new tray always has a piece that fits
const KEEP_GOING_SIZE = 4; // Keep going clears a square this wide in the middle

/** How often each power-up comes. The stronger one comes less often. */
export const LINES_POWERS = { turn: 5, blast: 3, single: 1 };

export class LinesGame extends Game {
	constructor(options) {
		super({ ...options, mode: 'lines', size: { cols: BOARD_SIZE, rows: BOARD_SIZE }, slotCount: TRAY_PIECES, banned: null });
		this.combo = 0; // clears in this run
		this.comboTries = 0; // pieces the player can still place with no clear before the combo ends
		this.lastPlaced = null; // the middle of the piece placed last, in cells
	}

	/** The player picks the row too, not only the column. */
	get placesFreely() {
		return true;
	}

	get powerKinds() {
		return Object.keys(LINES_POWERS);
	}

	get colors() {
		return MAX_COLORS;
	}

	get hasGems() {
		return true;
	}

	/** A new piece: a random shape in one color. Some have a gem in one block. */
	makePiece(shape = LINES_SHAPES.pick(this.rng())) {
		const color = this.randomColor();
		const cells = shape.map(([dx, dy]) => ({ dx, dy, color }));
		if (this.hasGems && this.rng() < GEM_CHANCE) cells[Math.floor(this.rng() * cells.length)].hasGem = true;
		return { id: this.nextId++, cells, ...pieceSize(cells) };
	}

	/** New pieces come as in every game. On a full board, one of them always fits (if any shape can). */
	refillTray() {
		const filled = super.refillTray();
		if (filled.length && this.blockCount() >= KIND_FROM_BLOCKS) this.makeOnePieceFit();
		return filled;
	}

	reroll() {
		super.reroll();
		this.makeOnePieceFit();
	}

	makeOnePieceFit() {
		if (this.hasMove()) return;
		const slot = this.pieces.findIndex(Boolean);
		const shape = LINES_SHAPES.pickWhere(this.rng(), (cells) => this.canPlaceShape(cells));
		if (slot >= 0 && shape) this.pieces[slot] = this.makePiece(shape);
	}

	/** A full column is no danger here. */
	dangerOf() {
		return 0;
	}

	// ---- placing a piece ----

	/** True when the piece fits with its top left corner at (x, y). */
	fitsAt(piece, x, y) {
		if (!piece || x < 0 || y < 0 || x + piece.w > this.cols || y + piece.h > this.rows) return false;
		return piece.cells.every((cell) => !this.get(x + cell.dx, y + cell.dy));
	}

	canPlaceShape(shape) {
		const cells = shape.map(([dx, dy]) => ({ dx, dy }));
		return this.canPlace({ cells, ...pieceSize(cells) });
	}

	canPlace(piece) {
		for (let y = 0; y <= this.rows - piece.h; y++) {
			for (let x = 0; x <= this.cols - piece.w; x++) if (this.fitsAt(piece, x, y)) return true;
		}
		return false;
	}

	/** Puts a tray piece on the board. Returns the new blocks with their cells, or null. */
	placeAt(slot, x, y) {
		const piece = this.pieces[slot];
		if (!this.fitsAt(piece, x, y)) return null;
		this.tick++;
		const placed = piece.cells.map(({ dx, dy, color, hasGem }) => {
			const block = { ...this.makeBlock(color), hasGem };
			this.grid[this.index(x + dx, y + dy)] = block;
			return { block, x: x + dx, y: y + dy, dx, dy };
		});
		this.pieces[slot] = null;
		this.lastPlaced = { x: x + (piece.w - 1) / 2, y: y + (piece.h - 1) / 2 };
		this.score += placed.length * PLACED_BLOCK_POINTS;
		this.turn++;
		this.stats.turns++;
		return placed;
	}

	/** Blocks stay where they are. */
	applyGravity() {
		return [];
	}

	// ---- clearing ----

	/** The full rows and columns, each as a list of cell indexes. isFilled(index) can add blocks to try. */
	fullLines(isFilled = (index) => Boolean(this.grid[index])) {
		const steps = [...Array(BOARD_SIZE).keys()];
		const rows = steps.map((y) => steps.map((x) => this.index(x, y)));
		const columns = steps.map((x) => steps.map((y) => this.index(x, y)));
		return [...rows, ...columns].filter((line) => line.every(isFilled));
	}

	/** The cells that would clear if the piece went to (x, y). */
	cellsClearedBy(piece, x, y) {
		const added = new Set(piece.cells.map((cell) => this.index(x + cell.dx, y + cell.dy)));
		return new Set(this.fullLines((index) => added.has(index) || Boolean(this.grid[index])).flat());
	}

	/** Clears the full lines, and a pending Blast. Returns what happened, or null when there is nothing to clear. */
	resolveStep() {
		const blast = this.pendingBlast;
		this.pendingBlast = null;
		const lines = this.fullLines();
		if (!lines.length && !blast) return null;

		this.tick++;
		const blocksBefore = this.blockCount();
		const groups = lines.map((cells) => ({ cells: new Set(cells) }));
		const cleared = this.clearCells(groups, blast);
		const allClear = isAllClear(blocksBefore, this.blockCount() === 0);
		if (lines.length) {
			this.combo++;
			this.comboTries = COMBO_TRIES;
		}
		const points = pointsForLines(lines.length) * comboMultiplier(this.combo) + (blast ? blast.cells.length * PLACED_BLOCK_POINTS : 0);
		const gems = cleared.filter(({ block }) => block.hasGem).length;
		const glints = this.glintsForClear(lines.length, allClear, gems);
		this.glints += glints;
		this.score += points;
		this.stats.cleared += cleared.length;
		this.stats.bestLines = Math.max(this.stats.bestLines, lines.length);
		this.stats.bestCombo = Math.max(this.stats.bestCombo, this.combo);
		const combo = lines.length ? this.combo : 0;
		return { chain: 1, combo, gems, origin: this.lastPlaced, lines: lines.length, groups, cleared, blast, falls: [], points, allClear, biggest: 0, mult: 1, glints };
	}

	glintsForClear(lineCount, allClear, gems) {
		return glintsForLines(lineCount, allClear) + gems * GEM_GLINTS;
	}

	/** A piece cleared nothing: the combo ends when the tries run out. */
	useComboTry() {
		this.comboTries = Math.max(0, this.comboTries - 1);
		if (this.comboTries === 0) this.combo = 0;
	}

	/** Ends a turn that cleared this many lines. Returns the power-up it earned ({ kind, lost }), or null. */
	finishTurn(lineCount) {
		if (!lineCount) this.useComboTry();
		const comboPays = lineCount > 0 && this.combo % REWARD_COMBO === 0;
		return lineCount >= REWARD_LINES || comboPays ? putInBag(this, LINES_POWERS) : null;
	}

	// ---- power-ups ----

	/** Turning a square does nothing, so a Turn is not spent on it. */
	canTurn(piece) {
		return Boolean(piece) && !isSameShape(piece.cells, turnedCells(piece.cells));
	}

	/** Spends a Turn on a tray piece: it turns once now, and turnPiece() turns it again for free until it is placed. */
	useTurn(slot) {
		if (!this.canTurn(this.pieces[slot]) || !this.takeFromBag('turn')) return false;
		this.pieces[slot] = { ...this.pieces[slot], turnsFreely: true };
		return this.turnPiece(slot);
	}

	/** Turns a tray piece that a Turn was spent on. */
	turnPiece(slot) {
		const piece = this.pieces[slot];
		if (!piece || !piece.turnsFreely) return false;
		const cells = turnedCells(piece.cells);
		this.pieces[slot] = { ...piece, cells, ...pieceSize(cells), id: this.nextId++ };
		return true;
	}

	/** Swaps a tray piece for one block of the same color. */
	useSingle(slot) {
		const piece = this.pieces[slot];
		if (!piece || piece.cells.length === 1 || !this.takeFromBag('single')) return false;
		this.pieces[slot] = { id: this.nextId++, cells: [{ dx: 0, dy: 0, color: piece.cells[0].color, hasGem: piece.cells.some((cell) => cell.hasGem) }], w: 1, h: 1 };
		return true;
	}

	// ---- the end of a game ----

	/** True when no piece fits, and no power-up in the bag can help. */
	get stuck() {
		if (this.hasMove() || this.bag.includes('blast') || this.bag.includes('single')) return false;
		const hasTurn = this.bag.includes('turn');
		return !this.pieces.some((piece) => piece && (hasTurn || piece.turnsFreely) && this.fitsWhenTurned(piece));
	}

	fitsWhenTurned(piece) {
		let cells = piece.cells;
		for (let turns = 1; turns < 4; turns++) {
			cells = turnedCells(cells);
			if (this.canPlace({ cells, ...pieceSize(cells) })) return true;
		}
		return false;
	}

	/** Keep going: clears a square in the middle. If still no piece fits, the tray gets new pieces for free. */
	useSecondWind() {
		if (!this.canSecondWind) return null;
		const first = (BOARD_SIZE - KEEP_GOING_SIZE) / 2;
		const isInMiddle = (step) => step >= first && step < first + KEEP_GOING_SIZE;
		const cleared = [];
		this.grid.forEach((block, idx) => {
			const x = this.columnOf(idx);
			const y = this.rowOf(idx);
			if (block && isInMiddle(x) && isInMiddle(y)) cleared.push({ idx, x, y, block });
		});
		for (const { idx } of cleared) this.grid[idx] = null;
		this.secondWindUsed = true;
		this.tick++;
		if (!this.hasMove()) {
			this.pieces = this.pieces.map(() => this.makePiece());
			this.makeOnePieceFit();
		}
		return cleared;
	}
}
