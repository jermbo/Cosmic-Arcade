// The rules of a puzzle: a board with blocks on it, a set list of pieces, and one goal: clear the whole board.
// Nothing is random, so a retry is the same puzzle. It has no power-ups, no gems and no Plunks for lines,
// because a retry is free. New stars pay the Plunks (see shop/wallet.js).

import { LinesGame } from './lines-game.js';
import { parseArt } from '../shapes/shape-list.js';
import { pieceSize } from '../pieces.js';

const TRAY_PIECES = 3;

export class PuzzleGame extends LinesGame {
	/** puzzle is an item of PUZZLES. number is its place in the list, and it also picks the colors. */
	constructor({ puzzle, number }) {
		super({ seed: number + 1, bagSize: 0 });
		this.puzzle = puzzle;
		this.number = number;
		puzzle.board.forEach((row, y) => {
			[...row].forEach((mark, x) => {
				if (mark === '#') this.grid[this.index(x, y)] = this.makeBlock(this.randomColor());
			});
		});
		this.waiting = puzzle.pieces.map((art) => this.pieceFromArt(art)); // the pieces that come later
		this.pieces = Array(TRAY_PIECES).fill(null);
		this.refillTray();
	}

	pieceFromArt(art) {
		const color = this.randomColor();
		const cells = parseArt(art.split('/')).map(([dx, dy]) => ({ dx, dy, color }));
		return { id: this.nextId++, cells, ...pieceSize(cells) };
	}

	get isPuzzle() {
		return true;
	}

	get hasGems() {
		return false;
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

	/** The combo works as in Lines, but it earns no power-up. */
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
