// A Kerblam puzzle: a board with blocks on it, a set list of pieces, and one goal: clear the whole board.
// Nothing is random, so a retry is the same puzzle. It has no power-ups, no gems and no Plunks for lines,
// because a retry is free. New stars pay the Plunks (see shop/wallet.js).

import { LinesBoard, TRAY_PIECES } from './lines-board.js';
import { parseArt } from '../shapes/shape-list.js';

export class PuzzleGame extends LinesBoard {
	/** puzzle is an item of PUZZLES. number is its place in the list, and it also picks the colors. */
	constructor({ puzzle, number }) {
		super({ seed: number + 1, bagSize: 0 });
		this.puzzle = puzzle;
		this.number = number;
		for (const [index, mark] of [...puzzle.board.join('')].entries()) {
			if (mark === '#') this.grid[index] = this.makeBlock(this.randomColor());
		}
		this.waiting = puzzle.pieces.map((art) => this.pieceOf(parseArt(art.split('/')))); // the pieces that come later
		this.refillTray();
	}

	get powerKinds() {
		return [];
	}

	/** The next pieces of the list come when the tray is empty. */
	refillTray() {
		if (this.pieces.some(Boolean) || !this.waiting.length) return [];
		this.pieces = Array.from({ length: TRAY_PIECES }, () => this.waiting.shift() ?? null);
		return this.pieces.map((_, slot) => slot);
	}

	glintsForClear() {
		return 0;
	}

	/** The combo works as in Endless, but it earns no power-up. */
	finishTurn(lineCount) {
		if (!lineCount) this.useComboTry();
		return null;
	}

	get isSolved() {
		return this.blockCount() === 0;
	}

	/** The puzzle is over: solved, or no piece can go anywhere. */
	get stuck() {
		return this.isSolved || !this.hasMove();
	}

	get canSecondWind() {
		return false;
	}

	/** 0 when it is not solved, then 1 to 3 by the score. */
	get stars() {
		if (!this.isSolved) return 0;
		if (this.score >= this.puzzle.threeStars) return 3;
		return this.score >= this.puzzle.twoStars ? 2 : 1;
	}
}
