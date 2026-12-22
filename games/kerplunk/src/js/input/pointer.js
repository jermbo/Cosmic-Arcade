// Touch and mouse on the canvas: drag a piece into the well, tap a power-up, or aim a Blast.

import { audio } from '../audio/sound-player.js';
import { capturePointer } from '../app/dom.js';
import { canvas, state, view, vibrate, canAct, cancelDrag } from '../play/session.js';
import { dropPiece } from '../play/move.js';
import { placePiece, turnSlot } from '../play/lines-play.js';
import { steerPiece } from '../play/rise-play.js';
import { wellPointerDown, wellPointerMove, wellPointerUp, wellPointerCancel } from './rise-touch.js';
import { activatePower, powerPointerDown, fireBlast } from '../play/use-power-ups.js';

const DRAG_START_PX = 9; // a touch must move this far to count as a drag

canvas.addEventListener('pointerdown', onPointerDown);
canvas.addEventListener('pointermove', onPointerMove);
canvas.addEventListener('pointerup', onPointerUp);
canvas.addEventListener('pointercancel', onPointerCancel);
canvas.addEventListener('contextmenu', (event) => event.preventDefault());

/** The point of a pointer event, in canvas pixels. */
function localPoint(event) {
	const rect = canvas.getBoundingClientRect();
	return { x: event.clientX - rect.left, y: event.clientY - rect.top };
}

function onPointerDown(event) {
	if (state.game && state.game.isSteered) {
		steeredPointerDown(event);
		return;
	}
	if (!canAct() || state.drag) return;
	const point = localPoint(event);
	if (state.power) {
		event.preventDefault();
		powerPointerDown(event, point);
		return;
	}
	const button = view.hitBar(point.x, point.y);
	if (button && button.type === 'chip') {
		event.preventDefault();
		activatePower(button.index);
		return;
	}
	const slot = view.hitSlot(point.x, point.y);
	if (slot === null || !state.game.pieces[slot]) return;
	event.preventDefault();
	pickUpPiece(event, slot, point);
}

/** Rise. A touch also counts while rows clear: it then takes the next piece as it comes in. */
function steeredPointerDown(event) {
	if (state.screen !== 'playing' || state.paused) return;
	event.preventDefault();
	const point = localPoint(event);
	const button = view.hitBar(point.x, point.y);
	if (button && button.type === 'chip') {
		if (canAct()) activatePower(button.index);
		return;
	}
	if (view.hitHold(point.x, point.y)) {
		steerPiece('hold');
		return;
	}
	wellPointerDown(event, point);
	capturePointer(canvas, event.pointerId);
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
		touch: event.pointerType !== 'mouse',
		geometry: null, // where the piece is now (see view.dragGeometry)
	};
	view.drag = state.drag;
	view.keyCursor = null;
	capturePointer(canvas, event.pointerId);
}

function onPointerMove(event) {
	if (state.game && state.game.isSteered) {
		wellPointerMove(event, localPoint(event));
		return;
	}
	if (state.power && state.power.kind === 'blast') {
		aimBlast(event);
		return;
	}
	const drag = state.drag;
	if (!drag || event.pointerId !== drag.id) return;
	const point = localPoint(event);
	if (!drag.moved && Math.hypot(point.x - drag.startX, point.y - drag.startY) > DRAG_START_PX) {
		drag.moved = true;
		audio.pick();
		vibrate(4);
	}
	if (!drag.moved) return;
	const geometry = view.dragGeometry(drag.piece, point, drag.touch);
	const changedPlace = geometry.over && drag.geometry && drag.geometry.over && (geometry.col !== drag.geometry.col || geometry.row !== drag.geometry.row);
	if (changedPlace) audio.move();
	drag.geometry = geometry;
}

/** A mouse previews the Blast as it moves; a finger aims while it is down. */
function aimBlast(event) {
	const point = localPoint(event);
	const cell = view.cellAt(point.x, point.y);
	if (cell && (event.pointerType === 'mouse' || state.aiming === event.pointerId)) view.aim = cell;
}

function onPointerUp(event) {
	if (state.game && state.game.isSteered) {
		wellPointerUp(event, localPoint(event));
		return;
	}
	if (state.aiming === event.pointerId) {
		releaseBlast(event);
		return;
	}
	const drag = state.drag;
	if (!drag || event.pointerId !== drag.id) return;
	state.drag = null;
	view.drag = null;
	if (!drag.moved) {
		if (state.game.placesFreely && canAct()) turnSlot(drag.slot);
		return;
	}
	const geometry = drag.geometry;
	if (geometry && geometry.valid && canAct()) {
		const left = (geometry.left - view.boardX) / view.cell;
		const top = (geometry.top - view.boardY) / view.cell;
		if (state.game.placesFreely) placePiece({ slot: drag.slot, x: geometry.col, y: geometry.row, left, top });
		else dropPiece({ slot: drag.slot, piece: drag.piece, col: geometry.col, left, top });
		return;
	}
	// It does not fit here: it flies back to the tray.
	if (geometry && geometry.over) audio.deny();
	view.returning = { slot: drag.slot, x: geometry ? geometry.left : drag.startX, y: geometry ? geometry.top : drag.startY, t: 0 };
}

/** Letting go of the well fires the Blast where the finger is. */
function releaseBlast(event) {
	state.aiming = null;
	const point = localPoint(event);
	const cell = view.cellAt(point.x, point.y);
	if (cell && canAct()) fireBlast(cell.x, cell.y);
	else view.aim = null;
}

function onPointerCancel(event) {
	wellPointerCancel(event);
	if (state.aiming !== null) {
		state.aiming = null;
		view.aim = null;
	}
	cancelDrag();
}
