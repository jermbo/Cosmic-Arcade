// What Kerblam and its puzzles share: a piece goes on any open spot, and a full row or column clears.
// Blocks never move, pieces never turn by themselves, and color does not matter.
//
// The random game is lines-game.js, and the puzzles are puzzle-game.js.

import { Game } from '../game.js';
import { pieceSize } from '../pieces.js';
import { pointsForLines, comboMultiplier, PLACED_BLOCK_POINTS } from '../line-scoring.js';

export const BOARD_SIZE = 8;
export const TRAY_PIECES = 3;
export const COMBO_TRIES = 3; // the combo ends after this many pieces in a row with no clear

export class LinesBoard extends Game {
	/** @param {{ seed: number, bagSize?: number }} options */
	constructor({ seed, bagSize }) {
		super({ size: { cols: BOARD_SIZE, rows: BOARD_SIZE }, slotCount: TRAY_PIECES, seed, bagSize });
		this.combo = 0; // clears in this run
		this.comboTries = 0; // pieces the player can still place with no clear before the combo ends
		this.lastPlaced = null; // the middle of the piece placed last, in cells
	}

	get rules() {
		return 'lines';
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

	canPlace(piece) {
		for (let y = 0; y <= this.rows - piece.h; y++) {
			for (let x = 0; x <= this.cols - piece.w; x++) if (this.fitsAt(piece, x, y)) return true;
		}
		return false;
	}

	/** True when a list of [dx, dy] fits somewhere. */
	canPlaceShape(shape) {
		const cells = shape.map(([dx, dy]) => ({ dx, dy }));
		return this.canPlace({ cells, ...pieceSize(cells) });
	}

	/** Puts a tray piece on the board. Returns the new blocks with their cells, or null. */
	placeAt(slot, x, y) {
		const piece = this.pieces[slot];
		if (!this.fitsAt(piece, x, y)) return null;
		this.pieces[slot] = null;
		this.lastPlaced = { x: x + (piece.w - 1) / 2, y: y + (piece.h - 1) / 2 };
		this.score += piece.cells.length * PLACED_BLOCK_POINTS;
		return this.putBlocks(piece.cells.map((cell) => ({ cell, x: x + cell.dx, y: y + cell.dy })));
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

	findClears() {
		const groups = this.fullLines().map((cells) => ({ cells: new Set(cells) }));
		return groups.length || this.pendingBlast ? { groups, blast: this.pendingBlast } : null;
	}

	/** Blocks stay where they are. */
	closeGaps() {
		return [];
	}

	payFor({ groups, blast, cleared, allClear }) {
		const lines = groups.length;
		if (lines) this.raiseCombo();
		const gems = cleared.filter(({ block }) => block.hasGem).length;
		const blastPoints = blast ? blast.cells.length * PLACED_BLOCK_POINTS : 0;
		this.stats.bestLines = Math.max(this.stats.bestLines, lines);
		return {
			points: pointsForLines(lines) * comboMultiplier(this.combo) + blastPoints,
			glints: this.glintsForClear(lines, allClear, gems),
			lines,
			combo: lines ? this.combo : 0,
			gems,
			origin: this.lastPlaced,
		};
	}

	// ---- the combo ----

	raiseCombo() {
		this.combo++;
		this.comboTries = COMBO_TRIES;
		this.stats.bestCombo = Math.max(this.stats.bestCombo, this.combo);
	}

	/** A piece cleared nothing: the combo ends when the tries run out. */
	useComboTry() {
		this.comboTries = Math.max(0, this.comboTries - 1);
		if (this.comboTries === 0) this.combo = 0;
	}
}
