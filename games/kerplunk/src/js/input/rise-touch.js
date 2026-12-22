// Touch and mouse in Kerfloat. A tap on a power-up uses it, and a tap on the hold card holds.
// Anywhere else on the canvas, the finger steers:
//   drag sideways   the piece follows the finger, column by column
//   drag up         the piece rises with the finger
//   tap             turn
//   flick up        send up
//   flick down      hold
// Each finger is on its own, so one can drag while another taps.

import { capturePointer } from '../app/dom.js';
import { canvas, state, view } from '../play/session.js';
import { dragPieceTo, liftPiece, steerPiece } from '../play/rise-play.js';
import { isOnHoldCard } from '../view/rise-view.js';
import { tapChip } from './power-bar-touch.js';

const TAP_ROOM_PX = 9; // a touch that moves less than this is a tap
const FLICK_WINDOW_MS = 100; // a flick is judged by the last part of the touch
const FLICK_PX = 24; // a flick goes at least this far in that time
const FLICK_SPEED = 0.55; // ... and at least this fast, in pixels per millisecond
const FLICK_STRAIGHTNESS = 1.5; // ... and this many times more up or down than sideways
const NEW_PIECE_GUARD_MS = 180; // a flick meant for the last piece must not send the new one

const touches = new Map(); // pointer id: the touch (see newTouch)

export const riseTouch = { down: onDown, move: onMove, up: onUp, cancel: onCancel };

/** A touch also counts while rows clear: it then takes the next piece as it comes in. */
function onDown(event, point) {
	if (state.screen !== 'playing' || state.paused) return;
	event.preventDefault();
	if (tapChip(event, point)) return;
	if (isOnHoldCard(view, point)) {
		steerPiece('hold');
		return;
	}
	startTouch(event, point);
	capturePointer(canvas, event.pointerId);
}

function startTouch(event, point) {
	if (event.isPrimary) touches.clear(); // a first finger: nothing older can still be down
	const touch = { startX: point.x, startY: point.y, moved: false, pieceId: null, samples: [] };
	addSample(touch, event, point);
	if (state.game.active) grabPiece(touch, event, point);
	touch.firstPieceId = touch.pieceId;
	touches.set(event.pointerId, touch);
}

/** Ties the touch to the piece that floats now. Drags count from here. */
function grabPiece(touch, event, point) {
	touch.pieceId = state.game.active.id;
	touch.grabbedAt = event.timeStamp;
	touch.anchorX = point.x; // the finger at this x means the column anchorColumn
	touch.anchorColumn = state.game.active.x;
	touch.anchorY = point.y;
}

function onMove(event, point) {
	const touch = touches.get(event.pointerId);
	if (!touch) return;
	const last = touch.samples[touch.samples.length - 1];
	addSample(touch, event, point);
	if (Math.hypot(point.x - touch.startX, point.y - touch.startY) > TAP_ROOM_PX) touch.moved = true;
	const { active } = state.game;
	if (!active || !touch.moved) return;
	if (touch.pieceId !== active.id) {
		grabPiece(touch, event, point);
		return;
	}
	// Only the main direction counts, so a flick up does not slip into the next column.
	const { dx, dy } = recentMove(touch);
	if (Math.abs(dx) >= Math.abs(dy)) {
		touch.anchorY += point.y - last.y;
		followSideways(touch, point);
	} else {
		touch.anchorX += point.x - last.x;
		followUp(touch, point);
	}
}

function followSideways(touch, point) {
	const { active, cols } = state.game;
	const wanted = touch.anchorColumn + Math.round((point.x - touch.anchorX) / view.cell);
	const column = Math.max(0, Math.min(cols - active.w, wanted));
	// Past a wall, the anchor moves along. So the piece comes back as soon as the finger does.
	touch.anchorX += (wanted - column) * view.cell;
	dragPieceTo(column);
}

/** The piece rises one row for each cell the finger goes up. It never comes back down. */
function followUp(touch, point) {
	touch.anchorY = Math.max(touch.anchorY, point.y);
	while (touch.anchorY - point.y >= view.cell && liftPiece()) touch.anchorY -= view.cell;
}

function onUp(event, point) {
	const touch = touches.get(event.pointerId);
	if (!touch) return;
	touches.delete(event.pointerId);
	const { active } = state.game;
	if (!active || touch.pieceId !== active.id) return;
	if (!touch.moved) {
		steerPiece('turn');
		return;
	}
	const isNewPiece = touch.pieceId !== touch.firstPieceId && event.timeStamp - touch.grabbedAt < NEW_PIECE_GUARD_MS;
	if (isNewPiece) return;
	addSample(touch, event, point);
	const flick = flickOf(touch);
	if (flick) steerPiece(flick);
}

function onCancel(event) {
	touches.delete(event.pointerId);
}

// ---- how the finger moves ----

/** Keeps where the finger was in the last FLICK_WINDOW_MS. */
function addSample(touch, event, { x, y }) {
	touch.samples.push({ x, y, time: event.timeStamp });
	while (event.timeStamp - touch.samples[0].time > FLICK_WINDOW_MS) touch.samples.shift();
}

function recentMove({ samples }) {
	const first = samples[0];
	const last = samples[samples.length - 1];
	return { dx: last.x - first.x, dy: last.y - first.y, ms: Math.max(1, last.time - first.time) };
}

/** 'up' or 'hold' for a flick up or down, or null when the finger did not flick. */
function flickOf(touch) {
	const { dx, dy, ms } = recentMove(touch);
	const distance = Math.abs(dy);
	if (distance < FLICK_PX || distance / ms < FLICK_SPEED || distance < Math.abs(dx) * FLICK_STRAIGHTNESS) return null;
	return dy < 0 ? 'up' : 'hold';
}
