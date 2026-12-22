// Kerfloat: steer one piece at a time as it floats up to the ceiling, and fill a row to clear it.
// Row 0 is the ceiling. The floating piece is `active` (find-room.js finds places for it),
// and the tray holds the next piece. Time comes from the page: float(seconds) moves the piece on.

import { Game } from '../game.js';
import { turnedPiece } from '../pieces.js';
import { pointsForLines, glintsForLines, PLACED_BLOCK_POINTS } from '../line-scoring.js';
import { filledCellsNear } from '../blast.js';
import { pickWeighted } from '../weighted-powers.js';
import { lowestCells } from '../second-wind.js';
import { hasRoom, restingRow, spotToTurn, nearestSpot } from './find-room.js';
import { rowCells, fullRows, fullestRows, closeRows } from './well-rows.js';
import { RISE_SHAPES } from './rise-shapes.js';
import { levelAfter, stepSecondsAt, pointsMultiplierAt } from './rise-levels.js';
import { PowerMeter } from './power-meter.js';

const WELL_SIZE = { cols: 9, rows: 16 };
const LOCK_SECONDS = 0.45; // a piece that touches the stack can still move for this long
const MOST_LOCK_RESETS = 12; // moving a touching piece starts its wait again, at most this many times
export const SLOW_SECONDS = 10;
const SLOW_FACTOR = 0.35;
const CLEAR_POWER_ROWS = 2;
export const BOMB_REACH = 2; // cells to each side of a Bomb that it clears: 2 is a square of 5 by 5
const KEEP_GOING_ROWS = 6;

/** How often each power-up comes. The stronger one comes less often. */
export const RISE_POWERS = { bomb: 4, slow: 3, clear: 2 };

export class RiseGame extends Game {
	/** startLevel is the level of the starting speed the player picked. */
	constructor({ startLevel = 1, seed, bagSize }) {
		super({ size: WELL_SIZE, slotCount: 1, seed, bagSize });
		this.active = null; // the floating piece: { ...piece, x, y }
		this.held = null; // the piece the player keeps for later
		this.canHold = true; // false after a hold, until the next piece comes in
		this.isBlocked = false; // true when a new piece had no room: the game is over
		this.startLevel = startLevel;
		this.rowsCleared = 0;
		this.meter = new PowerMeter();
		this.slowLeft = 0; // seconds of a Slow that are left
		this.pendingRows = null; // rows that a Clear takes in the next resolveStep
		this.restartTimers();
		this.refillTray();
	}

	restartTimers() {
		this.stepTimer = 0;
		this.lockTimer = 0;
		this.lockResets = 0;
	}

	get rules() {
		return 'rise';
	}

	get powerKinds() {
		return Object.keys(RISE_POWERS);
	}

	get level() {
		return levelAfter(this.rowsCleared, this.startLevel).level;
	}

	/** The rows to clear before the next level, or 0 at the last level. */
	get rowsToNextLevel() {
		return levelAfter(this.rowsCleared, this.startLevel).rowsLeft;
	}

	/** The seconds a piece takes to float up one row now. */
	get stepSeconds() {
		return stepSecondsAt(this.level);
	}

	makePiece() {
		return this.pieceOf(RISE_SHAPES.pick(this.rng()));
	}

	/** The next piece is never faded: it has not come in yet. */
	canPlace() {
		return true;
	}

	// ---- the floating piece ----

	/** Brings the next piece in at the bottom. Returns false, and ends the game, when it has no room. */
	spawn() {
		const spot = this.entrySpot(this.pieces[0]);
		this.isBlocked = !this.hasRoom(spot);
		if (this.isBlocked) return false;
		this.active = spot;
		this.pieces[0] = this.makePiece();
		this.canHold = true;
		this.restartTimers();
		return true;
	}

	/** Where a piece comes in: the middle of the bottom. */
	entrySpot(piece) {
		return { ...piece, x: Math.floor((this.cols - piece.w) / 2), y: this.rows - piece.h };
	}

	/**
	 * Keeps the floating piece for later. The held piece comes in, or the next one when nothing is held.
	 * Once for each piece, so a hold can not stop time. Returns false when it may not, or has no room.
	 */
	hold() {
		if (!this.active || !this.canHold) return false;
		const spot = this.entrySpot(this.held ?? this.pieces[0]);
		if (!this.hasRoom(spot)) return false;
		if (!this.held) this.pieces[0] = this.makePiece();
		const { x, y, ...floating } = this.active;
		this.held = floating;
		this.active = spot;
		this.canHold = false;
		this.restartTimers();
		return true;
	}

	hasRoom(spot) {
		return hasRoom(this, spot);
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

	/** Moves the piece up one row at once. */
	lift() {
		if (!this.active || !this.moveTo({ ...this.active, y: this.active.y - 1 })) return false;
		this.stepTimer = 0;
		return true;
	}

	/** Turns the piece a quarter to the right. */
	turnActive() {
		const spot = this.active && spotToTurn(this, this.active);
		return Boolean(spot) && this.moveTo(spot);
	}

	/** True when the floating piece touches the stack or the ceiling. */
	get isTouching() {
		return !this.hasRoom({ ...this.active, y: this.active.y - 1 });
	}

	/** The row where the floating piece would stop. */
	restingRow() {
		return restingRow(this, this.active);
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
		if (this.isTouching) {
			this.stepTimer = 0;
			this.lockTimer += seconds;
			return this.lockTimer >= LOCK_SECONDS;
		}
		this.lockTimer = 0;
		this.stepTimer += seconds * (isSlow ? SLOW_FACTOR : 1);
		while (this.stepTimer >= this.stepSeconds && !this.isTouching) {
			this.stepTimer -= this.stepSeconds;
			this.active = { ...this.active, y: this.active.y - 1 };
		}
		return false;
	}

	/** The seconds until the floating piece moves up a row, or locks when it touches the stack. */
	get secondsToNextMove() {
		if (this.isTouching) return LOCK_SECONDS - this.lockTimer;
		return (this.stepSeconds - this.stepTimer) / (this.slowLeft > 0 ? SLOW_FACTOR : 1);
	}

	/** The floating piece becomes blocks of the stack. A Bomb goes off in the next resolveStep. Returns the blocks with their cells. */
	lock() {
		const { cells, x, y } = this.active;
		this.active = null;
		this.score += cells.length * PLACED_BLOCK_POINTS;
		const placed = this.putBlocks(cells.map((cell) => ({ cell, x: x + cell.dx, y: y + cell.dy })));
		if (cells[0].isBomb) this.pendingBlast = { x, y, reach: BOMB_REACH, cells: filledCellsNear(this, x, y, BOMB_REACH) };
		return placed;
	}

	// ---- clearing ----

	/** The full rows, the rows of a Clear, and the blocks around a Bomb. */
	findClears() {
		const full = fullRows(this);
		const byPower = (this.pendingRows ?? []).filter((y) => !full.includes(y));
		this.pendingRows = null;
		const rows = [...full, ...byPower];
		if (!rows.length && !this.pendingBlast) return null;
		const groups = rows.map((y) => ({ cells: new Set(rowCells(this, y).filter((index) => this.grid[index])) }));
		return { groups, blast: this.pendingBlast, rows, fullCount: full.length };
	}

	closeGaps({ rows }) {
		const falls = closeRows(this, rows);
		this.keepActiveFree();
		return falls;
	}

	/** A full row pays for the row. A block that only a power-up cleared pays for one block. */
	payFor({ fullCount, cleared, allClear }) {
		const powerBlocks = cleared.length - fullCount * this.cols;
		const points = Math.round(pointsForLines(fullCount) * pointsMultiplierAt(this.level)) + powerBlocks * PLACED_BLOCK_POINTS;
		this.rowsCleared += fullCount; // after the points: a clear pays by the level it was made in
		this.stats.bestLines = Math.max(this.stats.bestLines, fullCount);
		return { points, glints: glintsForLines(fullCount, allClear), lines: fullCount };
	}

	/** After a Clear, a row that moved up can sit where the piece floats. The piece then goes to the nearest place with room. */
	keepActiveFree() {
		if (!this.active || this.hasRoom(this.active)) return;
		// A Clear empties 2 rows at the bottom, and every shape can lie flat in 2 rows. So one of the two has room.
		this.active = nearestSpot(this, this.active) ?? nearestSpot(this, turnedPiece(this.active));
	}

	/** Ends a turn that cleared this many rows. Returns the power-up it earned ({ kind, lost }), or null. */
	finishTurn(rowCount) {
		this.meter.add(rowCount);
		if (!this.meter.isFull) return null;
		if (this.bag.length >= this.bagSize) {
			this.meter.waitFull();
			return null;
		}
		this.meter.spend();
		return this.earnPower(() => pickWeighted(this, RISE_POWERS));
	}

	// ---- power-ups ----

	useSlow() {
		if (!this.takeFromBag('slow')) return false;
		this.slowLeft = SLOW_SECONDS;
		return true;
	}

	/** The floating piece becomes one block that blows a hole in the stack where it comes to rest. */
	useBomb() {
		if (!this.active || this.active.cells[0].isBomb || !this.takeFromBag('bomb')) return false;
		const { x, y, w, cells } = this.active;
		const middle = (w - 1) / 2;
		const [cell] = [...cells].sort((a, b) => Math.abs(a.dx - middle) - Math.abs(b.dx - middle));
		this.active = { id: this.nextId++, cells: [{ dx: 0, dy: 0, color: cell.color, isBomb: true }], w: 1, h: 1, x: x + cell.dx, y: y + cell.dy };
		return true;
	}

	/** Marks the fullest rows. The next resolveStep clears them. */
	useClear() {
		const rows = fullestRows(this, CLEAR_POWER_ROWS);
		if (!rows.length || !this.takeFromBag('clear')) return false;
		this.pendingRows = rows;
		return true;
	}

	// ---- the end of a game ----

	get stuck() {
		return this.isBlocked;
	}

	/** Keep going clears the rows closest to the bottom. Call spawn() after it. */
	secondWindCells() {
		return lowestCells(this, KEEP_GOING_ROWS);
	}
}
