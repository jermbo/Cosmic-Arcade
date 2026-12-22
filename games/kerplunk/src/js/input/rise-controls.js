// The four buttons of Rise, under the well. (Touch on the well itself is in rise-touch.js.)

import { $ } from '../app/dom.js';
import { steerPiece } from '../play/rise-play.js';

const REPEAT_AFTER_MS = 190; // holding left or right starts to repeat after this long
const REPEAT_EVERY_MS = 55;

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
