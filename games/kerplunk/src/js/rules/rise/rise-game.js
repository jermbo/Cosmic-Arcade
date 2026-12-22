// The rules of Rise: steer one piece at a time as it floats up to the ceiling, and fill a row to clear it.
// Row 0 is the ceiling. The floating piece is `active`, and the tray holds the next piece.
//
// It is a Game (see ../game.js) with its own way to move, clear and earn. Time comes from the page:
// float(seconds) moves the piece on.

import { Game } from '../game.js';
import { MAX_COLORS } from '../game-settings.js';
import { pieceSize } from '../pieces.js';
import { isAllClear } from '../scoring.js';
import { pointsForLines, glintsForLines, PLACED_BLOCK_POINTS } from '../line-scoring.js';
import { putInBag } from '../weighted-powers.js';
import { turnedCells } from '../shapes/shape-set.js';
import { useSecondWind } from '../second-wind.js';
import { RISE_SHAPES } from './rise-shapes.js';

const WELL_SIZE = { cols: 9, rows: 16 };
export const REWARD_ROWS = 2; // rows cleared with one piece that earn a power-up
export const REWARD_EVERY_ROWS = 5; // every 5th row earns one too
const ROWS_PER_LEVEL = 8;
const FIRST_STEP_SECONDS = 0.8; // the time a piece takes to float up one row at level 1
const FASTEST_STEP_SECONDS = 0.09;
const LEVEL_SPEEDUP = 0.84; // each level takes this much of the time of the one before
const LOCK_SECONDS = 0.45; // a piece that touches the stack can still move for this long
const MOST_LOCK_RESETS = 12; // moving a touching piece starts its wait again, at most this many times
export const SLOW_SECONDS = 10;
const SLOW_FACTOR = 0.35;
const CLEAR_POWER_ROWS = 2;
const KEEP_GOING_ROWS = 6;

/** How often each power-up comes. The stronger one comes less often. */
export const RISE_POWERS = { swap: 5, slow: 3, clear: 1 };

/** Places to try, in order, when a turned or swapped piece does not fit where it is: [columns, rows]. */
const NUDGES = [[0, 0], [-1, 0], [1, 0], [0, 1], [-1, 1], [1, 1], [-2, 0], [2, 0], [0, 2]];

export class RiseGame extends Game {
	constructor(options) {
		super({ ...options, mode: 'rise', size: WELL_SIZE, slotCount: 1, banned: null });
		this.active = null; // the floating piece: { ...piece, x, y }
		this.isBlocked = false; // true when a new piece had no room: the game is over
		this.rowsCleared = 0;
		this.slowLeft = 0; // seconds of a Slow that are left
		this.pendingRows = null; // rows that a Clear takes in the next resolveStep
		this.restartTimers();
	}

	restartTimers() {
		this.stepTimer = 0;
		this.lockTimer = 0;
		this.lockResets = 0;
	}

	/** The player steers a floating piece. There is no tray to drag from. */
	get isSteered() {
		return true;
	}

	get powerKinds() {
		return Object.keys(RISE_POWERS);
	}

	get colors() {
		return MAX_COLORS;
	}

	get level() {
		return 1 + Math.floor(this.rowsCleared / ROWS_PER_LEVEL);
	}

	/** The seconds a piece takes to float up one row now. */
	get stepSeconds() {
		return Math.max(FASTEST_STEP_SECONDS, FIRST_STEP_SECONDS * LEVEL_SPEEDUP ** (this.level - 1));
	}

	makePiece() {
		const shape = RISE_SHAPES.pick(this.rng());
		const color = this.randomColor();
		const cells = shape.map(([dx, dy]) => ({ dx, dy, color }));
		return { id: this.nextId++, cells, ...pieceSize(cells) };
	}

	/** How far down the stack of a column reaches. A column can have gaps here. */
	height(x) {
		for (let y = this.rows - 1; y >= 0; y--) if (this.get(x, y)) return y + 1;
		return 0;
	}

	/** The next piece is never faded: it has not come in yet. */
	canPlace() {
		return true;
	}

	// ---- the floating piece ----

	/** Brings the next piece in at the bottom. Returns false, and ends the game, when it has no room. */
	spawn() {
		const piece = this.pieces[0];
		const spot = { ...piece, x: Math.floor((this.cols - piece.w) / 2), y: this.rows - piece.h };
		this.isBlocked = !this.hasRoom(spot);
		if (this.isBlocked) return false;
		this.active = spot;
		this.pieces[0] = this.makePiece();
		this.restartTimers();
		return true;
	}

	hasRoom({ cells, x, y }) {
		return cells.every(({ dx, dy }) => {
			const column = x + dx;
			const row = y + dy;
			return column >= 0 && column < this.cols && row >= 0 && row < this.rows && !this.get(column, row);
		});
	}

	/** Puts the floating piece in a new place, if it has room there. */
	moveTo(spot) {
		if (!this.active || !this.hasRoom(spot)) return false;
		this.active = spot;
		if (this.lockTimer > 0 && this.lockResets < MOST_LOCK_RESETS) {
			this.lockTimer = 0;
			this.lockResets++;
		}
		return true;
	}

	/** Moves the piece one column left (-1) or right (1). */
	steer(step) {
		return Boolean(this.active) && this.moveTo({ ...this.active, x: this.active.x + step });
	}

	/** Turns the piece a quarter to the right. It moves over a little when it has no room to turn. */
	turnActive() {
		if (!this.active) return false;
		const cells = turnedCells(this.active.cells);
		const size = pieceSize(cells);
		// A piece that just came in moves up, so a tall one does not hang out of the bottom.
		const y = Math.min(this.active.y, this.rows - size.h);
		return this.moveToNearby({ ...this.active, cells, ...size, y });
	}

	moveToNearby(spot) {
		return NUDGES.some(([columns, rows]) => this.moveTo({ ...spot, x: spot.x + columns, y: spot.y + rows }));
	}

	/** The row where the floating piece would stop. */
	restingRow() {
		let { y } = this.active;
		while (this.hasRoom({ ...this.active, y: y - 1 })) y--;
		return y;
	}

	/** Sends the piece straight up. Call lock() after it. */
	sendUp() {
		this.active = { ...this.active, y: this.restingRow() };
	}

	/** Lets time pass. Returns true when the piece has come to rest and must lock. */
	float(seconds) {
		if (!this.active) return false;
		const isSlow = this.slowLeft > 0;
		this.slowLeft = Math.max(0, this.slowLeft - seconds);
		if (!this.hasRoom({ ...this.active, y: this.active.y - 1 })) {
			this.stepTimer = 0;
			this.lockTimer += seconds;
			return this.lockTimer >= LOCK_SECONDS;
		}
		this.lockTimer = 0;
		this.stepTimer += seconds * (isSlow ? SLOW_FACTOR : 1);
		while (this.stepTimer >= this.stepSeconds && this.hasRoom({ ...this.active, y: this.active.y - 1 })) {
			this.stepTimer -= this.stepSeconds;
			this.active = { ...this.active, y: this.active.y - 1 };
		}
		return false;
	}

	/** The floating piece becomes blocks of the stack. Returns them with their cells. */
	lock() {
		const { cells, x, y } = this.active;
		this.tick++;
		const placed = cells.map(({ dx, dy, color }) => {
			const block = this.makeBlock(color);
			this.grid[this.index(x + dx, y + dy)] = block;
			return { block, x: x + dx, y: y + dy, dx, dy };
		});
		this.active = null;
		this.score += placed.length * PLACED_BLOCK_POINTS;
		this.turn++;
		this.stats.turns++;
		return placed;
	}

	// ---- clearing ----

	rowCells(y) {
		return Array.from({ length: this.cols }, (_, x) => this.index(x, y));
	}

	fullRows() {
		return [...Array(this.rows).keys()].filter((y) => this.rowCells(y).every((index) => this.grid[index]));
	}

	/** Clears the full rows, and the rows of a Clear. Returns what happened, or null when there is nothing to clear. */
	resolveStep() {
		const full = this.fullRows();
		const byPower = (this.pendingRows ?? []).filter((y) => !full.includes(y));
		this.pendingRows = null;
		const rows = [...full, ...byPower];
		if (!rows.length) return null;

		this.tick++;
		const blocksBefore = this.blockCount();
		const groups = rows.map((y) => ({ cells: new Set(this.rowCells(y).filter((index) => this.grid[index])) }));
		const powerBlocks = groups.slice(full.length).reduce((sum, group) => sum + group.cells.size, 0);
		const cleared = this.clearCells(groups, null);
		const falls = this.closeRows(rows);
		const allClear = isAllClear(blocksBefore, this.blockCount() === 0);
		const points = pointsForLines(full.length) + powerBlocks * PLACED_BLOCK_POINTS;
		const glints = glintsForLines(full.length, allClear);
		this.glints += glints;
		this.score += points;
		this.rowsCleared += full.length;
		this.stats.cleared += cleared.length;
		this.stats.bestLines = Math.max(this.stats.bestLines, full.length);
		return { chain: 1, lines: full.length, groups, cleared, blast: null, falls, points, allClear, biggest: 0, mult: 1, glints };
	}

	/** The rows below each cleared row move up as they are. Blocks keep their gaps. */
	closeRows(clearedRows) {
		const moves = [];
		let nextRow = 0;
		for (let y = 0; y < this.rows; y++) {
			if (clearedRows.includes(y)) continue;
			for (let x = 0; x < this.cols && nextRow !== y; x++) {
				const block = this.get(x, y);
				this.grid[this.index(x, nextRow)] = block;
				this.grid[this.index(x, y)] = null;
				if (block) moves.push({ block, x, fromY: y, toY: nextRow });
			}
			nextRow++;
		}
		return moves;
	}

	/** Ends a turn that cleared this many rows. Returns the power-up it earned ({ kind, lost }), or null. */
	finishTurn(rowCount) {
		const rowsBefore = this.rowsCleared - rowCount;
		const passedReward = Math.floor(this.rowsCleared / REWARD_EVERY_ROWS) > Math.floor(rowsBefore / REWARD_EVERY_ROWS);
		return rowCount >= REWARD_ROWS || passedReward ? putInBag(this, RISE_POWERS) : null;
	}

	// ---- power-ups ----

	useSlow() {
		if (!this.takeFromBag('slow')) return false;
		this.slowLeft = SLOW_SECONDS;
		return true;
	}

	/** Swaps the floating piece with the next one, if the next one has room near it. */
	useSwap() {
		if (!this.active || !this.bag.includes('swap')) return false;
		const { x, y, ...floating } = this.active;
		const next = this.pieces[0];
		const column = Math.max(0, Math.min(this.cols - next.w, x));
		const row = Math.min(this.rows - next.h, y);
		if (!this.moveToNearby({ ...next, x: column, y: row })) return false;
		this.pieces[0] = floating;
		return this.takeFromBag('swap');
	}

	/** Marks the fullest rows. The next resolveStep clears them. */
	useClear() {
		const blocksIn = (y) => this.rowCells(y).filter((index) => this.grid[index]).length;
		const filled = [...Array(this.rows).keys()].filter((y) => blocksIn(y) > 0);
		if (!filled.length || !this.takeFromBag('clear')) return false;
		this.pendingRows = filled.sort((a, b) => blocksIn(b) - blocksIn(a) || b - a).slice(0, CLEAR_POWER_ROWS);
		return true;
	}

	// ---- the end of a game ----

	get stuck() {
		return this.isBlocked;
	}

	/** Keep going: clears the rows closest to the bottom. Call spawn() after it. */
	useSecondWind() {
		return useSecondWind(this, KEEP_GOING_ROWS);
	}
}
