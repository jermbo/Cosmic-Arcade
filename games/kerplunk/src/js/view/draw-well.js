// Draws the well: its card with the empty cells, and the red warning under a column that is close to full.

import { roundRect, DANGER_RED } from './canvas-shapes.js';

const WELL_MARGIN = 0.6; // cells of room around the well card in its picture

/** Draws the well card and its empty cells once into its own canvas, since they do not change. */
export function buildWellLayer(view) {
	const { cell, pixelRatio, theme, game } = view;
	const cols = game ? game.cols : 7;
	const rows = game ? game.rows : 9;
	const margin = cell * WELL_MARGIN;
	const canvas = document.createElement('canvas');
	canvas.width = Math.round((view.boardW + margin * 2) * pixelRatio);
	canvas.height = Math.round((view.boardH + margin * 2) * pixelRatio);
	const ctx = canvas.getContext('2d');
	ctx.scale(pixelRatio, pixelRatio);

	const frame = cell * 0.14; // the card is a little bigger than the cells
	const x = margin - frame;
	const y = margin - frame;
	const w = view.boardW + frame * 2;
	const h = view.boardH + frame * 2;
	ctx.fillStyle = theme.shadow;
	roundRect(ctx, x + theme.shadowOffset, y + theme.shadowOffset, w, h, theme.cornerRadius);
	ctx.fill();
	ctx.fillStyle = theme.well;
	roundRect(ctx, x, y, w, h, theme.cornerRadius);
	ctx.fill();
	const outline = theme.outlineWidth;
	ctx.lineWidth = outline;
	ctx.strokeStyle = theme.ink;
	roundRect(ctx, x + outline / 2, y + outline / 2, w - outline, h - outline, theme.cornerRadius);
	ctx.stroke();
	for (let row = 0; row < rows; row++) {
		for (let column = 0; column < cols; column++) ctx.drawImage(view.sprites.slot, margin + column * cell, margin + row * cell, cell, cell);
	}
	return { canvas, margin };
}

/** The well card, and a red warning at the tray end of each column that is close to full. */
export function drawWell(view) {
	const { ctx, cell, game, wellLayer } = view;
	const { canvas, margin } = wellLayer;
	ctx.drawImage(canvas, view.boardX - margin, view.boardY - margin, canvas.width / view.pixelRatio, canvas.height / view.pixelRatio);
	const floorY = view.boardY + view.boardH;
	ctx.fillStyle = DANGER_RED;
	for (let x = 0; x < game.cols; x++) {
		const danger = game.dangerOf(x);
		if (danger === 0) continue;
		const left = view.boardX + x * cell;
		ctx.globalAlpha = 0.18 + danger * 0.08 + 0.08 * Math.sin(view.time * 6);
		ctx.fillRect(left, floorY - cell * 0.18, cell, cell * 0.18);
		ctx.globalAlpha *= 0.45;
		ctx.fillRect(left, floorY - cell * 2, cell, cell * 2);
	}
	ctx.globalAlpha = 1;
}
