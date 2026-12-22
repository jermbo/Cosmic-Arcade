// A frame loop that runs only while there is something to show.
//
// A plain requestAnimationFrame loop runs 60 times a second (120 on some phones)
// for as long as the page is open, even when nothing on the screen changes.
// Each frame wakes the processor, so the phone never gets to rest.
//
// Here the frame function says how many frames it wants next:
//   Infinity  every frame the screen offers (something moves: a drag, a fall)
//   20        a slow pulse or blink is enough; the loop sleeps between frames
//   0         nothing moves: the loop stops until wake() is called
//
// The loop stops in the background, and wakes for a moment on any touch or key,
// so a tap that changes the game is always drawn.

import { isAsleep, onSleep, onWake } from './life.js';
import { perfNote } from './meter.js';

const WAKE_EVENTS = ['pointerdown', 'pointermove', 'pointerup', 'click', 'keydown', 'keyup', 'change', 'input', 'wheel'];
const SETTLE_MS = 300; // after a wake, frames run this long even if the game says 0, so a late change still draws
const FULL_SPEED_FPS = 50; // at or above this, every screen frame is used; below it, a timer waits between frames
const LONGEST_DT = 0.25; // seconds: a frame never reports a longer step than this

/**
 * Starts a frame loop. `frame(dt, now)` draws one frame and returns how many
 * frames a second it wants next (0 stops the loop). dt is in seconds.
 * Returns { wake, stop }: wake() starts it again after a change; stop() ends it for good.
 */
export function frameLoop(frame, { wakeOnInput = true } = {}) {
	let rafId = 0;
	let timerId = 0;
	let lastTime = 0; // 0 after a rest: the first frame then gets dt 0, so nothing jumps
	let settleUntil = 0;
	let stopped = false;
	let wokeBy = 'start'; // the last thing that woke the loop, for the ?perf meter

	const step = (now) => {
		rafId = 0;
		if (stopped || isAsleep()) return;
		const dt = lastTime ? Math.min(LONGEST_DT, (now - lastTime) / 1000) : 0;
		lastTime = now;
		const wanted = frame(dt, now);
		const settling = performance.now() < settleUntil;
		// On the ?perf meter: frames the game did not ask for, and the event that woke the loop.
		if (settling && !wanted) perfNote(`woke by ${wokeBy}`);
		schedule(settling ? Infinity : wanted);
	};

	const schedule = (fps) => {
		if (!fps || fps <= 0) {
			lastTime = 0;
			return;
		}
		if (fps >= FULL_SPEED_FPS) rafId = requestAnimationFrame(step);
		else timerId = setTimeout(() => ((timerId = 0), (rafId = requestAnimationFrame(step))), 1000 / fps);
	};

	const cancel = () => {
		cancelAnimationFrame(rafId);
		clearTimeout(timerId);
		rafId = 0;
		timerId = 0;
		lastTime = 0;
	};

	const wake = (event) => {
		if (stopped) return;
		// A mouse that only hovers sends a stream of moves. It wakes the loop only with a button down;
		// a game whose hover changes the screen calls wake() itself.
		if (event && event.type === 'pointermove' && event.buttons === 0) return;
		wokeBy = event && event.type ? event.type : 'code';
		settleUntil = performance.now() + SETTLE_MS;
		if (rafId) return;
		// A slow frame waits on a timer: skip the wait.
		if (timerId) {
			clearTimeout(timerId);
			timerId = 0;
		}
		if (!isAsleep()) rafId = requestAnimationFrame(step);
	};

	const offSleep = onSleep(cancel);
	const offWake = onWake(wake);
	if (wakeOnInput) for (const type of WAKE_EVENTS) window.addEventListener(type, wake, { capture: true, passive: true });

	wake();

	return {
		wake,
		stop() {
			stopped = true;
			cancel();
			offSleep();
			offWake();
			if (wakeOnInput) for (const type of WAKE_EVENTS) window.removeEventListener(type, wake, { capture: true });
		},
	};
}
