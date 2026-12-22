// What only Kerblam has on the canvas: a piece goes on any open spot, the glow of the combo,
// and the next pieces of a puzzle.

import { roundRect, pulse, MONO_FONT } from './canvas-shapes.js';
import { PALETTE } from './sprites/block-sprites.js';
import { BASIC_VIEW } from './basic-view.js';
import { computeLayout } from './layout.js';
import { drawGhostBlocks } from './ghost.js';

const TRAY = { scale: 0.4, pieceRows: 5, slotBlocks: 6.4 }; // the pieces are up to 5 blocks long, so the tray blocks are small (see computeLayout)
const GLOW_FROM_COMBO = 2; // a first clear does not glow yet
const HOT_COMBO = 5; // from here the glow is red
const FULL_GLOW_COMBO = 7;

export const linesView = {
	...BASIC_VIEW,

	layout: (screen) => computeLayout({ ...screen, tray: TRAY, hasBar: true }),

	/** The piece snaps to the nearest cells under it. */
	dragPlace(view, piece, { left, top }) {
		const { cell, game } = view;
		const col = Math.round((left - view.boardX) / cell);
		const row = Math.round((top - view.boardY) / cell);
		const over = col >= 0 && row >= 0 && col + piece.w <= game.cols && row + piece.h <= game.rows;
		return { col, row, over, valid: over && game.fitsAt(piece, col, row) };
	},

	keyPlace(game, piece, cursor) {
		const col = Math.min(cursor.col, game.cols - piece.w);
		const row = Math.min(cursor.row, game.rows - piece.h);
		return { col, row, valid: game.fitsAt(piece, col, row) };
	},

	restingCells: (game, { piece, col, row }) => piece.cells.map((cell) => ({ cell, x: col + cell.dx, y: row + cell.dy })),

	/** The whole line is marked, so the ghost needs no marks of its own. */
	preview: (game, { piece, col, row }) => ({ cells: game.cellsClearedBy(piece, col, row), ghost: new Set() }),

	/** The keyboard has no lifted piece to look at, so it also shows a place where the piece does not fit. */
	drawGhost(view, target) {
		if (target.valid || !view.drag) drawGhostBlocks(view, target);
	},

	isGlowing: (view) => view.game.combo >= GLOW_FROM_COMBO,
	drawBehindBlocks: drawComboGlow,
	drawBesideWell: drawNextPieces,
};

/** The board glows while a combo is on: a wider frame for a longer combo, amber first and then red. */
function drawComboGlow(view) {
	const { ctx, cell, theme, game } = view;
	const { combo } = game;
	if (combo < GLOW_FROM_COMBO) return;
	const strength = Math.min(1, combo / FULL_GLOW_COMBO);
	const width = 3 + cell * 0.14 * strength;
	const room = cell * 0.14 + width / 2;
	ctx.strokeStyle = ctx.fillStyle = PALETTE[combo >= HOT_COMBO ? 0 : 1].base;
	ctx.globalAlpha = 0.65 + 0.3 * pulse(view.time, 3 + combo * 0.5);
	ctx.lineWidth = width;
	roundRect(ctx, view.boardX - room, view.boardY - room, view.boardW + room * 2, view.boardH + room * 2, theme.cornerRadius + width);
	ctx.stroke();
	ctx.globalAlpha = 0.05 + 0.09 * strength;
	ctx.fillRect(view.boardX, view.boardY, view.boardW, view.boardH);
	ctx.globalAlpha = 1;
}

/** A puzzle has no power-ups, so its bar shows the pieces that come after the tray. */
function drawNextPieces(view) {
	const { ctx, bar, cell, game, theme } = view;
	if (!game.waiting?.length) return; // only a puzzle has a list
	const middleY = bar.y + bar.h / 2;
	ctx.font = `500 ${Math.max(11, Math.round(cell * 0.28))}px ${MONO_FONT}`;
	ctx.textAlign = 'left';
	ctx.textBaseline = 'middle';
	ctx.fillStyle = theme.text;
	ctx.fillText('NEXT', bar.x, middleY);
	let x = bar.x + cell * 1.3;
	for (const piece of game.waiting) {
		const size = Math.min(cell * 0.24, bar.h / piece.h);
		const top = middleY - (piece.h * size) / 2;
		for (const { dx, dy, color } of piece.cells) ctx.drawImage(view.sprites.plain[color], x + dx * size, top + dy * size, size, size);
		x += piece.w * size + cell * 0.5;
	}
}
