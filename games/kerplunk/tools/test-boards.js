// Hand-made boards and pieces for the rule tests. (Not a test file itself.)

import { parseArt } from '../src/js/rules/shapes/shape-list.js';
import { pieceSize } from '../src/js/rules/pieces.js';

let nextPieceId = 9000; // far from the ids a game gives

/** Puts blocks in the well. rows go from the ceiling down: '.' is empty, a digit is a color, and '#' is any color. */
export function fillWell(game, rows) {
	game.grid.fill(null);
	rows.forEach((row, y) => {
		[...row].forEach((mark, x) => {
			if (mark !== '.') game.grid[game.index(x, y)] = game.makeBlock(mark === '#' ? 0 : Number(mark));
		});
	});
	return game;
}

/** A piece from rows of text, all in one color. */
export function pieceFrom(art, color = 1) {
	const cells = parseArt(art).map(([dx, dy]) => ({ dx, dy, color }));
	return { id: nextPieceId++, cells, ...pieceSize(cells) };
}

/** A piece from rows of digits, where each digit is a color. */
export function colorPiece(rows) {
	const cells = rows.flatMap((row, dy) => [...row].flatMap((mark, dx) => (mark === '.' ? [] : [{ dx, dy, color: Number(mark) }])));
	return { id: nextPieceId++, cells, ...pieceSize(cells) };
}

/** The well as rows of text, to compare with what fillWell() takes. */
export function wellRows(game) {
	return Array.from({ length: game.rows }, (_, y) => Array.from({ length: game.cols }, (_, x) => game.get(x, y)?.color ?? '.').join(''));
}

/** The seeds from 1 up to and with this number, to try a rule on many games. */
export const seedsUpTo = (last) => Array.from({ length: last }, (_, i) => i + 1);
