// The controls of Rise: the four buttons under the well, and drag and tap on the well itself.

import { $ } from '../app/dom.js';
import { view } from '../play/session.js';
import { steerPiece } from '../play/rise-play.js';

const REPEAT_AFTER_MS = 190; // holding left or right starts to repeat after this long
const REPEAT_EVERY_MS = 55;
const TAP_ROOM_PX = 9; // a touch that moves less than this is a tap

let repeatTimer = 0;

$('rise-controls').addEventListener('pointerdown', (event) => {
	const button = event.target.closest('[data-steer]');
	if (!button) return;
	event.preventDefault();
	const control = button.dataset.steer;
	steerPiece(control);
	if (control === 'left' || control === 'right') startRepeating(control);
});
for (const type of ['pointerup', 'pointercancel', 'blur']) window.addEventListener(type, stopRepeating);

function startRepeating(control) {
	stopRepeating();
	const repeat = () => {
		steerPiece(control);
		repeatTimer = setTimeout(repeat, REPEAT_EVERY_MS);
	};
	repeatTimer = setTimeout(repeat, REPEAT_AFTER_MS);
}

function stopRepeating() {
	clearTimeout(repeatTimer);
}

/** Enter or Space on a focused button. (A pointer was handled by pointerdown, and has a detail above 0.) */
$('rise-controls').addEventListener('click', (event) => {
	const button = event.target.closest('[data-steer]');
	if (button && event.detail === 0) steerPiece(button.dataset.steer);
});

// ---- on the well ----

let touch = null; // the finger on the well: { id, startX, startY, lastX, moved }

export function wellPointerDown(event, point) {
	touch = { id: event.pointerId, startX: point.x, startY: point.y, lastX: point.x, moved: false };
}

/** The piece moves one column each time the finger goes one cell sideways. */
export function wellPointerMove(event, point) {
	if (!touch || event.pointerId !== touch.id) return;
	if (Math.hypot(point.x - touch.startX, point.y - touch.startY) > TAP_ROOM_PX) touch.moved = true;
	while (Math.abs(point.x - touch.lastX) >= view.cell) {
		const step = Math.sign(point.x - touch.lastX);
		touch.lastX += step * view.cell;
		steerPiece(step < 0 ? 'left' : 'right');
	}
}

/** A tap turns the piece. */
export function wellPointerUp(event) {
	if (!touch || event.pointerId !== touch.id) return;
	const isTap = !touch.moved;
	touch = null;
	if (isTap) steerPiece('turn');
}
