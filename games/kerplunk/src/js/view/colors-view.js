// What only Kersplat has on the canvas: a piece goes in a column, a beam shows the column,
// and the blocks that would match show a mark.

import { DANGER_RED } from './canvas-shapes.js';
import { BASIC_VIEW } from './basic-view.js';
import { computeLayout } from './layout.js';
import { drawGhostBlocks } from './ghost.js';

const TRAY = { scale: 0.62, pieceRows: 3, slotBlocks: 3.7 }; // see computeLayout
const DROP_ZONE_ROOM = 1.5; // cells beside the well where a dragged piece still counts as over it
const ROOM_BELOW_WELL = 0.6; // and cells below it

export const colorsView = {
	...BASIC_VIEW,

	/** In Timed the power-ups act by themselves, so there is no bar. */
	layout: ({ game, ...screen }) => computeLayout({ ...screen, tray: TRAY, hasBar: !game?.autoPowers }),

	dragPlace(view, piece, { left, top, pointX }) {
		const { cell, game, boardX, boardY, boardW, boardH } = view;
		const col = Math.max(0, Math.min(game.cols - piece.w, Math.round((left - boardX) / cell)));
		const besideRoom = cell * DROP_ZONE_ROOM;
		const isBeside = pointX > boardX - besideRoom && pointX < boardX + boardW + besideRoom;
		const over = isBeside && top + piece.h * cell < boardY + boardH + cell * ROOM_BELOW_WELL;
		return { col, over, valid: over && game.fits(piece, col) };
	},

	keyPlace(game, piece, cursor) {
		const col = Math.min(cursor.col, game.cols - piece.w);
		return { col, valid: game.fits(piece, col) };
	},

	restingCells: (game, { piece, col }) => game.landing(piece, col),

	/** Tries the drop on a copy of the game. */
	preview(game, { piece, col }) {
		const trial = game.clone();
		const placed = trial.place(0, col, piece);
		const cells = new Set(trial.findGroups().flatMap((group) => [...group.cells]));
		// The ghost shows where the rigid piece rests, so note which of its cells end up in a match.
		const matching = placed.filter(({ block }) => cells.has(trial.grid.indexOf(block)));
		return { cells, ghost: new Set(matching.map(({ x, y }) => `${x},${y}`)) };
	},

	/** A soft beam over the columns of the piece, and its ghost where it would land (or a red X). */
	drawGhost(view, target) {
		const { ctx, cell, theme } = view;
		ctx.globalAlpha = target.valid ? 0.07 : 0.16;
		ctx.fillStyle = target.valid ? theme.ink : DANGER_RED;
		ctx.fillRect(view.boardX + target.col * cell, view.boardY, target.piece.w * cell, view.boardH);
		ctx.globalAlpha = 1;
		if (target.valid) drawGhostBlocks(view, target);
		else drawNoFit(view, target);
	},
};

/** A red X at the tray end of the columns, where the piece does not fit. */
function drawNoFit(view, { piece, col }) {
	const { ctx, cell, theme } = view;
	const left = view.boardX + col * cell;
	const right = left + piece.w * cell;
	const floorY = view.boardY + view.boardH;
	ctx.strokeStyle = DANGER_RED;
	ctx.lineWidth = theme.outlineWidth;
	ctx.beginPath();
	ctx.moveTo(left + cell * 0.3, floorY - cell * 0.3);
	ctx.lineTo(right - cell * 0.3, floorY - cell * 0.7);
	ctx.moveTo(right - cell * 0.3, floorY - cell * 0.3);
	ctx.lineTo(left + cell * 0.3, floorY - cell * 0.7);
	ctx.stroke();
}
