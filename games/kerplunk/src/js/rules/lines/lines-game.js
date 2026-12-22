// Kerblam, Endless and Timed: random pieces, gems, and power-ups for big clears and combos.
// How a piece is placed and what clears is in lines-board.js.

import { LinesBoard, BOARD_SIZE } from './lines-board.js';
import { pieceSize, turnedPiece } from '../pieces.js';
import { glintsForLines } from '../line-scoring.js';
import { useBlast, blastArea } from '../blast.js';
import { pickWeighted } from '../weighted-powers.js';
import { isSameShape } from '../shapes/shape-set.js';
import { LINES_SHAPES } from './lines-shapes.js';

export const REWARD_LINES = 2; // lines cleared with one piece that earn a power-up
export const REWARD_COMBO = 3; // the combo earns a power-up at 3, 6, 9 and so on
const GEM_CHANCE = 1 / 6; // how many of the new pieces carry a gem
export const GEM_GLINTS = 2;
const KIND_FROM_BLOCKS = 32; // with this many blocks on the board, a new tray always has a piece that fits
const KEEP_GOING_SIZE = 4; // Keep going clears a square this wide in the middle

/** How often each power-up comes. The stronger one comes less often. */
export const LINES_POWERS = { turn: 5, blast: 3, single: 1 };

export class LinesGame extends LinesBoard {
	constructor(options) {
		super(options);
		this.refillTray();
	}

	get powerKinds() {
		return Object.keys(LINES_POWERS);
	}

	// ---- the tray ----

	/** A new piece: a random shape in one color. Some have a gem in one block. */
	makePiece(shape = LINES_SHAPES.pick(this.rng())) {
		const piece = this.pieceOf(shape);
		if (this.rng() < GEM_CHANCE) piece.cells[Math.floor(this.rng() * piece.cells.length)].hasGem = true;
		return piece;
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

	// ---- earning ----

	glintsForClear(lineCount, allClear, gems) {
		return glintsForLines(lineCount, allClear) + gems * GEM_GLINTS;
	}

	/** Ends a turn that cleared this many lines. Returns the power-up it earned ({ kind, lost }), or null. */
	finishTurn(lineCount) {
		if (!lineCount) this.useComboTry();
		const comboPays = lineCount > 0 && this.combo % REWARD_COMBO === 0;
		if (lineCount < REWARD_LINES && !comboPays) return null;
		return this.earnPower(() => pickWeighted(this, LINES_POWERS));
	}

	// ---- power-ups ----

	blastArea(x, y) {
		return blastArea(this, x, y);
	}

	useBlast(x, y) {
		return useBlast(this, x, y);
	}

	/** Turning a square does nothing, so a Turn is not spent on it. */
	canTurn(piece) {
		return Boolean(piece) && !isSameShape(piece.cells, turnedPiece(piece).cells);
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
		if (!piece?.turnsFreely) return false;
		this.pieces[slot] = { ...turnedPiece(piece), id: this.nextId++ };
		return true;
	}

	/** Swaps a tray piece for one block of the same color. A gem in the piece stays. */
	useSingle(slot) {
		const piece = this.pieces[slot];
		if (!piece || piece.cells.length === 1 || !this.takeFromBag('single')) return false;
		const cells = [{ dx: 0, dy: 0, color: piece.cells[0].color, hasGem: piece.cells.some((cell) => cell.hasGem) }];
		this.pieces[slot] = { id: this.nextId++, cells, ...pieceSize(cells) };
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
		let turned = piece;
		for (let turns = 1; turns < 4; turns++) {
			turned = turnedPiece(turned);
			if (this.canPlace(turned)) return true;
		}
		return false;
	}

	/** Keep going: clears a square in the middle. If still no piece fits, the tray gets new pieces for free. */
	useSecondWind() {
		const cleared = super.useSecondWind();
		if (cleared && !this.hasMove()) {
			this.pieces = this.pieces.map(() => this.makePiece());
			this.makeOnePieceFit();
		}
		return cleared;
	}

	secondWindCells() {
		const first = (BOARD_SIZE - KEEP_GOING_SIZE) / 2;
		const isInMiddle = (step) => step >= first && step < first + KEEP_GOING_SIZE;
		return [...this.grid.keys()].filter((index) => this.grid[index] && isInMiddle(this.columnOf(index)) && isInMiddle(this.rowOf(index)));
	}
}
