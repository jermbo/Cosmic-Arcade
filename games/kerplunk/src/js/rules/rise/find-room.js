// Where a floating piece has room in the well. A spot is a piece with a place: { cells, w, h, x, y }.

import { turnedPiece } from '../pieces.js';

/** Places to try, in order, when a turned piece does not fit where it is: [columns, rows]. */
const NUDGES = [[0, 0], [-1, 0], [1, 0], [0, 1], [-1, 1], [1, 1], [-2, 0], [2, 0], [0, 2]];

/** True when every cell of the spot is empty and inside the well. */
export function hasRoom(game, { cells, x, y }) {
	return cells.every(({ dx, dy }) => {
		const column = x + dx;
		const row = y + dy;
		return column >= 0 && column < game.cols && row >= 0 && row < game.rows && !game.get(column, row);
	});
}

/** The row where the piece would stop if it went straight up. */
export function restingRow(game, piece) {
	let { y } = piece;
	while (hasRoom(game, { ...piece, y: y - 1 })) y--;
	return y;
}

/** The spot of the piece after a quarter turn. It moves over a little when it has no room to turn. Undefined when it can not turn. */
export function spotToTurn(game, piece) {
	const turned = turnedPiece(piece);
	// A piece that just came in moves up, so a tall one does not hang out of the bottom.
	const y = Math.min(turned.y, game.rows - turned.h);
	return NUDGES.map(([columns, rows]) => ({ ...turned, x: turned.x + columns, y: y + rows })).find((spot) => hasRoom(game, spot));
}

/** The free spot closest to where the piece is, or null when it fits nowhere. */
export function nearestSpot(game, piece) {
	const distance = ({ x, y }) => Math.abs(x - piece.x) + Math.abs(y - piece.y);
	let nearest = null;
	for (let y = game.rows - piece.h; y >= 0; y--) {
		for (let x = 0; x <= game.cols - piece.w; x++) {
			const spot = { ...piece, x, y };
			if (hasRoom(game, spot) && (!nearest || distance(spot) < distance(nearest))) nearest = spot;
		}
	}
	return nearest;
}
