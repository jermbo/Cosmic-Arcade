// Touch and mouse in a game with a tray (Kersplat and Kerblam): drag a piece into the well, or tap a power-up.
// While a power-up waits for its target, power-touch.js takes the touch.

import { audio } from '../audio/sound-player.js';
import { capturePointer } from '../app/dom.js';
import { canvas, state, view, vibrate, canAct, cancelDrag } from '../play/session.js';
import { playOf } from '../play/game-plays.js';
import { slotAt, dragGeometry } from '../view/under-finger.js';
import { tapChip } from './power-bar-touch.js';
import { powerPointerDown, aimBlast, releaseBlast, stopAiming } from './power-touch.js';

const DRAG_START_PX = 9; // a touch must move this far to count as a drag

export const trayTouch = { down: onDown, move: onMove, up: onUp, cancel: onCancel };

function onDown(event, point) {
	if (!canAct() || state.drag) return;
	if (state.power) {
		event.preventDefault();
		powerPointerDown(event, point);
		return;
	}
	if (tapChip(event, point)) return;
	const slot = slotAt(view, point);
	if (slot === null || !state.game.pieces[slot]) return;
	event.preventDefault();
	pickUpPiece(event, slot, point);
}

/** The piece stays in its slot until the pointer moves far enough to count as a drag. */
function pickUpPiece(event, slot, point) {
	state.drag = {
		slot,
		id: event.pointerId,
		startX: point.x,
		startY: point.y,
		moved: false,
		piece: state.game.pieces[slot],
		isTouch: event.pointerType !== 'mouse',
		geometry: null, // where the piece is now (see dragGeometry)
	};
	view.drag = state.drag;
	view.keyCursor = null;
	capturePointer(canvas, event.pointerId);
}

function onMove(event, point) {
	if (state.power?.kind === 'blast') {
		aimBlast(event, point);
		return;
	}
	const { drag } = state;
	if (drag?.id !== event.pointerId) return;
	if (!drag.moved && Math.hypot(point.x - drag.startX, point.y - drag.startY) > DRAG_START_PX) startDrag(drag);
	if (drag.moved) moveDrag(drag, point);
}

function startDrag(drag) {
	drag.moved = true;
	audio.pick();
	vibrate(4);
}

/** The piece follows the finger. It clicks each time it would go to another place. */
function moveDrag(drag, point) {
	const before = drag.geometry;
	const geometry = dragGeometry(view, drag.piece, point, drag.isTouch);
	const wasAndIsOver = geometry.over && before?.over;
	if (wasAndIsOver && (geometry.col !== before.col || geometry.row !== before.row)) audio.move();
	drag.geometry = geometry;
}

function onUp(event, point) {
	if (state.aiming === event.pointerId) {
		releaseBlast(point);
		return;
	}
	const { drag } = state;
	if (drag?.id !== event.pointerId) return;
	state.drag = null;
	view.drag = null;
	if (drag.moved) letGo(drag);
	else if (canAct()) playOf(state.game).tapPiece(drag.slot);
}

/** The piece goes in where it is, or flies back to the tray when it does not fit there. */
function letGo({ slot, geometry }) {
	const { left, top, col, row, over, valid } = geometry;
	if (valid && canAct()) {
		playOf(state.game).placePiece({ slot, col, row, left: (left - view.boardX) / view.cell, top: (top - view.boardY) / view.cell });
		return;
	}
	if (over) audio.deny();
	view.returning = { slot, x: left, y: top, t: 0 };
}

function onCancel() {
	stopAiming();
	cancelDrag();
}
