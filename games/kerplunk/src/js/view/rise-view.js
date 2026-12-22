// What only Kerfloat has on the canvas: the floating piece, the place where it will stop, the held piece, and the words beside the well.

import { drawCard, drawDashedOutline, roundRect, MONO_FONT, DANGER_RED } from './canvas-shapes.js';
import { BOMB_REACH } from '../rules/rise/rise-game.js';
import { BASIC_VIEW } from './basic-view.js';
import { computeRiseLayout } from './rise-layout.js';
import { drawPieceAt } from './draw-tray.js';

const USED_HOLD_ALPHA = 0.35; // the held piece is faded until it can come back
const SLIDE_SPEED = 28; // how fast the drawn piece catches up with the real one
const CLOSE_ENOUGH = 0.005; // cells: closer than this, the drawn piece snaps into place
const FIRST_SLIDE_SECONDS = 1 / 60; // the first step of a slide: the loop may have rested before it, so its own time is too long
const HOLD_TOUCH_ROOM = 0.3; // cells above the hold card that still count as a tap on it

export const riseView = {
	...BASIC_VIEW,
	layout: computeRiseLayout,
	update: updateFloating,
	/** Between two steps the floating piece is still, and the main loop can rest. */
	isMoving: (view) => Boolean(view.floating?.isSliding),
	drawInWell: drawFloating,
	drawBesideWell(view) {
		drawHold(view);
		drawLabels(view);
	},
};

/** True when a point is on the card of the held piece. */
export function isOnHoldCard({ holdBox, cell }, point) {
	const { x, y, w, h } = holdBox;
	return point.x >= x && point.x < x + w && point.y >= y - cell * HOLD_TOUCH_ROOM && point.y < y + h;
}

/** The drawn piece slides after the real one, so a step looks smooth. A new or turned piece jumps to its place. */
function updateFloating(view, dt) {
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
	const catchUp = Math.min(1, (floating.isSliding ? dt : Math.min(dt, FIRST_SLIDE_SECONDS)) * SLIDE_SPEED);
	floating.x = slideToward(active.x, floating.x, catchUp);
	floating.y = slideToward(active.y, floating.y, catchUp);
	floating.isSliding = floating.x !== active.x || floating.y !== active.y;
}

function slideToward(target, position, catchUp) {
	const next = position + (target - position) * catchUp;
	return Math.abs(target - next) < CLOSE_ENOUGH ? target : next;
}

function drawFloating(view) {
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
	if (active.cells[0].isBomb) drawBombArea(view, active.x, row);
	if (row === active.y) return;
	const left = view.boardX + active.x * cell;
	const top = view.boardY + row * cell;
	drawPieceAt(view, active, left, top, cell, 0.4);
	if (active.cells[0].isBomb) return; // its frame shows the place
	ctx.strokeStyle = theme.ink;
	ctx.globalAlpha = 0.7;
	ctx.lineWidth = 2;
	for (const { dx, dy } of active.cells) {
		roundRect(ctx, left + dx * cell + 3, top + dy * cell + 3, cell - 6, cell - 6, cell * 0.08);
		ctx.stroke();
	}
	ctx.globalAlpha = 1;
}

/** The cells that a Bomb would clear, with a dashed red frame. The well cuts the frame off at its edges. */
function drawBombArea(view, column, row) {
	const { ctx, cell, game, theme, boardX, boardY } = view;
	const left = Math.max(0, column - BOMB_REACH);
	const top = Math.max(0, row - BOMB_REACH);
	const right = Math.min(game.cols, column + BOMB_REACH + 1);
	const bottom = Math.min(game.rows, row + BOMB_REACH + 1);
	ctx.strokeStyle = DANGER_RED;
	ctx.lineWidth = 3;
	ctx.setLineDash([cell * 0.25, cell * 0.15]);
	roundRect(ctx, boardX + left * cell + 1, boardY + top * cell + 1, (right - left) * cell - 2, (bottom - top) * cell - 2, theme.cornerRadius);
	ctx.stroke();
	ctx.setLineDash([]);
}

/** The held piece in its card, or an empty dashed card. */
function drawHold(view) {
	const { ctx, cell, game, theme, holdBox, trayCell } = view;
	const { x, y, w, h } = holdBox;
	const { held } = game;
	if (!held) {
		drawDashedOutline(ctx, theme, x + 1, y + 1, w - 2, h - 2, { dash: cell * 0.16, gap: cell * 0.12, alpha: 0.55 });
		return;
	}
	drawCard(ctx, theme, x, y, w, h, { fill: theme.card });
	drawPieceAt(view, held, x + (w - held.w * trayCell) / 2, y + (h - held.h * trayCell) / 2, trayCell, game.canHold ? 1 : USED_HOLD_ALPHA);
}

/** "Next" and "Hold" above their cards, and the time left of a Slow under the power-ups. */
function drawLabels(view) {
	const { ctx, cell, game, theme, slots, holdBox, bar } = view;
	const middle = slots[0].x + slots[0].w / 2;
	ctx.fillStyle = theme.text;
	ctx.textAlign = 'center';
	ctx.textBaseline = 'middle';
	ctx.font = `500 ${Math.max(11, Math.round(cell * 0.4))}px ${MONO_FONT}`;
	ctx.fillText('NEXT', middle, view.boardY + cell * 0.25);
	ctx.fillText('HOLD', middle, holdBox.y - cell * 0.3);
	if (game.slowLeft > 0) ctx.fillText(`SLOW ${Math.ceil(game.slowLeft)}S`, middle, bar.y + (bar.h + cell * 0.25) * game.bagSize + cell * 0.5);
}
