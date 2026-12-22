// A small dev meter in the corner of a game. Turn it on with the version line on the title
// screen (seven taps), Settings → Performance overlay, or ?perf in the address.
//
//   fps     frames the page drew in the last second
//   timers  setTimeout and setInterval calls that ran in the last second
//   loops   endless CSS animations running now
//   idle    shown once the player has gone idle (see idle.js)
//   a note  why the game draws now, if it tells (see perfNote)
//   from    the file that asked for most of the frames, when frames run
//
// The goal: a screen where nothing moves shows fps 0, timers 0 to 1, loops 0.
// Tap the meter once to turn the overlay off (page reload).

import { isIdle } from './idle.js';
import { perfOverlay, setPerfOverlay } from './perf.js';

let note = '';
let meterOn = false;

/**
 * A short note for the meter: why the game wants frames now ("drag", "clock"). Costs nothing
 * without the overlay. Clear it with ''.
 */
export function perfNote(text) {
	if (meterOn) note = text;
}

/** The file name of the code that called requestAnimationFrame, read from a stack trace. */
function callerFile() {
	const lines = (new Error().stack || '').split('\n');
	for (const line of lines) {
		const match = line.match(/([\w.-]+\.(?:js|ts|svelte))/);
		if (match && match[1] !== 'meter.js') return match[1];
	}
	return '?';
}

function startMeter() {
	meterOn = true;
	let frames = 0;
	let timers = 0;
	let lastFrameTime = -1;
	/** @type {Map<string, number>} frame requests by file, this second */
	const askers = new Map();

	// Count frames: many callbacks can share one frame, so count each frame time once.
	const requestFrame = window.requestAnimationFrame.bind(window);
	window.requestAnimationFrame = (callback) => {
		const file = callerFile();
		askers.set(file, (askers.get(file) || 0) + 1);
		return requestFrame((time) => {
			if (time !== lastFrameTime) {
				lastFrameTime = time;
				frames++;
			}
			callback(time);
		});
	};

	// Count timer runs. The meter's own timer uses the original, so it does not count itself.
	const setTimer = window.setTimeout.bind(window);
	const setRepeat = window.setInterval.bind(window);
	const counted = (fn) => (typeof fn === 'function' ? (...args) => (timers++, fn(...args)) : fn);
	window.setTimeout = (fn, ms, ...args) => setTimer(counted(fn), ms, ...args);
	window.setInterval = (fn, ms, ...args) => setRepeat(counted(fn), ms, ...args);

	const box = document.createElement('button');
	box.type = 'button';
	box.setAttribute('aria-label', 'Performance overlay. Tap to hide.');
	box.style.cssText =
		'position:fixed;left:6px;bottom:6px;z-index:2147483647;padding:3px 7px;border-radius:6px;border:0;' +
		'background:#000c;color:#fff;font:11px/1.3 ui-monospace,monospace;cursor:pointer;text-align:left;white-space:pre';
	box.addEventListener('click', () => setPerfOverlay(false));
	const show = () => document.body && !box.isConnected && document.body.append(box);

	setRepeat(() => {
		show();
		const loops = document.getAnimations ? document.getAnimations().filter((a) => a.playState === 'running' && a.effect?.getTiming().iterations === Infinity).length : 0;
		const busiest = [...askers].sort((a, b) => b[1] - a[1])[0];
		const from = frames && busiest ? `\nfrom ${busiest[0]}` : '';
		box.textContent = `tap to hide\nfps ${frames}  timers ${timers}  loops ${loops}${isIdle() ? '  idle' : ''}${note ? `  · ${note}` : ''}${from}`;
		frames = 0;
		timers = 0;
		askers.clear();
	}, 1000);
}

if (perfOverlay()) startMeter();