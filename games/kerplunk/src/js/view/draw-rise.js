// Draws what only Rise has: the floating piece, the place where it will stop, and the words beside the well.

import { roundRect, MONO_FONT } from './canvas-shapes.js';
import { drawPieceAt } from './draw-tray.js';

const SLIDE_SPEED = 28; // how fast the drawn piece catches up with the real one

/** The drawn piece slides after the real one, so a step looks smooth. A new or turned piece jumps to its place. */
export function updateFloating(view, dt) {
	const { active } = view.game;
	if (!active) {
		view.floating = null;
		return;
	}
	const { floating } = view;
	if (!floating || floating.id !== active.id || floating.cells !== active.cells) {
		view.floating = { id: active.id, cells: active.cells, x: active.x, y: active.y };
		return;
	}
	const catchUp = Math.min(1, dt * SLIDE_SPEED);
	floating.x += (active.x - floating.x) * catchUp;
	floating.y += (active.y - floating.y) * catchUp;
}

export function drawFloating(view) {
	const { game, floating, cell } = view;
	if (!game.active || !floating) return;
	drawRestingPlace(view);
	drawPieceAt(view, game.active, view.boardX + floating.x * cell, view.boardY + floating.y * cell, cell);
}

/** A see-through piece where the floating one would stop. */
function drawRestingPlace(view) {
	const { ctx, cell, game, theme } = view;
	const { active } = game;
	const row = game.restingRow();
	if (row === active.y) return;
	const left = view.boardX + active.x * cell;
	const top = view.boardY + row * cell;
	drawPieceAt(view, active, left, top, cell, 0.4);
	ctx.strokeStyle = theme.ink;
	ctx.globalAlpha = 0.7;
	ctx.lineWidth = 2;
	for (const { dx, dy } of active.cells) {
		roundRect(ctx, left + dx * cell + 3, top + dy * cell + 3, cell - 6, cell - 6, cell * 0.08);
		ctx.stroke();
	}
	ctx.globalAlpha = 1;
}

/** "Next" above the next piece, and the speed (or the time left of a Slow) under the power-ups. */
export function drawRiseLabels(view) {
	const { ctx, cell, game, theme, slots, bar } = view;
	const middle = slots[0].x + slots[0].w / 2;
	const status = game.slowLeft > 0 ? `Slow ${Math.ceil(game.slowLeft)}s` : `Speed ${game.level}`;
	ctx.fillStyle = theme.text;
	ctx.textAlign = 'center';
	ctx.textBaseline = 'middle';
	ctx.font = `500 ${Math.max(11, Math.round(cell * 0.4))}px ${MONO_FONT}`;
	ctx.fillText('NEXT', middle, view.boardY + cell * 0.25);
	ctx.fillText(status.toUpperCase(), middle, bar.y + (bar.h + cell * 0.25) * game.bagSize + cell * 0.5);
}
