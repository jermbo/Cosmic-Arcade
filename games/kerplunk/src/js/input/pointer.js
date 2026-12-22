// Touch and mouse on the canvas. This file listens, and hands each event to the game in play:
// tray-touch.js for a game with a tray, and rise-touch.js for Kerfloat.

import { canvas, state } from '../play/session.js';
import { playOf } from '../play/game-plays.js';
import { trayTouch } from './tray-touch.js';
import { riseTouch } from './rise-touch.js';

const newestMoves = new Map(); // pointer id: its newest move, which waits for the next frame

canvas.addEventListener('pointerdown', (event) => handleNow('down', event));
canvas.addEventListener('pointerup', (event) => handleNow('up', event));
canvas.addEventListener('pointercancel', (event) => handleNow('cancel', event));
canvas.addEventListener('pointermove', (event) => newestMoves.set(event.pointerId, event)); // the touch itself wakes the main loop
canvas.addEventListener('contextmenu', (event) => event.preventDefault());

/** The main loop calls this at the start of a frame. A finger can send many moves between two frames, and only the last one shows. */
export function runPointerMoves() {
	for (const event of newestMoves.values()) handle('move', event);
	newestMoves.clear();
}

/** The move before a touch ends still counts, so it goes first. */
function handleNow(phase, event) {
	runPointerMoves();
	handle(phase, event);
}

/** phase is 'down', 'move', 'up' or 'cancel'. */
function handle(phase, event) {
	if (!state.game) return;
	const touch = playOf(state.game).hasTray ? trayTouch : riseTouch;
	touch[phase](event, localPoint(event));
}

/** The point of a pointer event, in canvas pixels. */
function localPoint(event) {
	const rect = canvas.getBoundingClientRect();
	return { x: event.clientX - rect.left, y: event.clientY - rect.top };
}
