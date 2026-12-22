// Draws what only Lines (Kerblam) has: the glow of the combo, the gems, and the next pieces of a puzzle.

import { roundRect, pulse, MONO_FONT } from './canvas-shapes.js';
import { PALETTE } from './sprites/block-sprites.js';

export const GLOW_FROM_COMBO = 2; // a first clear does not glow yet
const HOT_COMBO = 5; // from here the glow is red
const FULL_GLOW_COMBO = 7;
const GEM_SIZE = 0.27; // from the middle of the block to a tip, in blocks

/** The board glows while a combo is on: a wider frame for a longer combo, amber first and then red. */
export function drawComboGlow(view) {
	const { ctx, cell, theme, game } = view;
	const combo = game.combo ?? 0;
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

/** A gem in the middle of a block at (x, y), for a block `size` pixels wide. */
export function drawGem(ctx, x, y, size) {
	const middleX = x + size / 2;
	const middleY = y + size / 2;
	const r = size * GEM_SIZE;
	const facet = (points, fill) => {
		ctx.fillStyle = fill;
		ctx.beginPath();
		points.forEach(([dx, dy], i) => (i ? ctx.lineTo(middleX + dx * r, middleY + dy * r) : ctx.moveTo(middleX + dx * r, middleY + dy * r)));
		ctx.closePath();
		ctx.fill();
	};
	facet([[-0.6, -0.8], [0.6, -0.8], [1.1, -0.15], [0, 1.1], [-1.1, -0.15]], '#ffffff');
	facet([[0.6, -0.8], [1.1, -0.15], [0, 1.1], [0.35, -0.15]], '#a9e4ff');
	ctx.strokeStyle = '#111111';
	ctx.lineWidth = Math.max(1.2, size * 0.05);
	ctx.lineJoin = 'round';
	ctx.beginPath();
	[[-0.6, -0.8], [0.6, -0.8], [1.1, -0.15], [0, 1.1], [-1.1, -0.15]].forEach(([dx, dy], i) => (i ? ctx.lineTo(middleX + dx * r, middleY + dy * r) : ctx.moveTo(middleX + dx * r, middleY + dy * r)));
	ctx.closePath();
	ctx.stroke();
}

/** A puzzle has no power-ups, so its bar shows the pieces that come after the tray. */
export function drawNextPieces(view) {
	const { ctx, bar, cell, game, theme } = view;
	if (!game.waiting.length) return;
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
