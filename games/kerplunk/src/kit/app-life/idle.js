// Idle: the player has not touched the game for a while. A phone is often left on
// the table with a game open, so looping decoration stops until the next touch.
//
// While idle:
//   - every CSS or Web Animations loop (iterations: infinite) is paused, then
//     goes on from the same spot at the next touch;
//   - <html> has data-idle, for a game's own CSS;
//   - onIdle listeners hear it, so a canvas game can stop its ambient frames.
//
// Battery saver is one setting for the whole arcade, saved in localStorage. It
// makes idle come sooner, and sets data-battery-saver on <html> so a game can
// drop decoration it can live without.

const IDLE_AFTER_MS = 12000;
const SAVER_IDLE_AFTER_MS = 4000;
const SAVER_KEY = 'arcade:battery-saver';
const ACTIVITY_EVENTS = ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchstart'];

/** @type {Set<(idle: boolean) => void>} */
const idleListeners = new Set();
/** @type {Set<(on: boolean) => void>} */
const saverListeners = new Set();
/** The loops this file paused, so a wake plays only those. */
const pausedLoops = new Set();

let idle = false;
let timer = 0;
let started = false;
let saverOn = readSaver();

function readSaver() {
	try {
		return localStorage.getItem(SAVER_KEY) === '1';
	} catch {
		return false;
	}
}

function start() {
	if (started || typeof document === 'undefined') return;
	started = true;
	for (const type of ACTIVITY_EVENTS) window.addEventListener(type, markActive, { capture: true, passive: true });
	// Another game tab can change the setting.
	window.addEventListener('storage', (event) => {
		if (event.key === SAVER_KEY) applySaver(readSaver());
	});
	document.documentElement.toggleAttribute('data-battery-saver', saverOn);
	armTimer();
}

function armTimer() {
	clearTimeout(timer);
	timer = setTimeout(goIdle, saverOn ? SAVER_IDLE_AFTER_MS : IDLE_AFTER_MS);
}

function markActive() {
	armTimer();
	if (!idle) return;
	idle = false;
	document.documentElement.removeAttribute('data-idle');
	playLoops();
	tell(idleListeners, false);
}

function goIdle() {
	if (idle) return;
	idle = true;
	document.documentElement.setAttribute('data-idle', '');
	pauseLoops();
	tell(idleListeners, true);
}

/** True for a running animation that never ends: a bob, a blink, a glow. */
function isEndlessLoop(animation) {
	const timing = animation.effect && animation.effect.getTiming ? animation.effect.getTiming() : null;
	return animation.playState === 'running' && timing && timing.iterations === Infinity;
}

function pauseLoops() {
	if (!document.getAnimations) return;
	for (const animation of document.getAnimations()) {
		if (!isEndlessLoop(animation)) continue;
		animation.pause();
		pausedLoops.add(animation);
	}
}

function playLoops() {
	for (const animation of pausedLoops) if (animation.playState === 'paused') animation.play();
	pausedLoops.clear();
}

function tell(listeners, value) {
	for (const fn of [...listeners]) {
		try {
			fn(value);
		} catch (err) {
			console.error(err);
		}
	}
}

function applySaver(on) {
	if (on === saverOn) return;
	saverOn = on;
	document.documentElement.toggleAttribute('data-battery-saver', on);
	armTimer();
	tell(saverListeners, on);
}

/** True when the player has not touched the game for a while. */
export function isIdle() {
	start();
	return idle;
}

/** Runs `fn(true)` when the player goes idle and `fn(false)` at the next touch. Returns a function that stops it. */
export function onIdle(fn) {
	start();
	idleListeners.add(fn);
	return () => idleListeners.delete(fn);
}

/** True when Battery saver is on. It is one setting for every game in the arcade. */
export function batterySaver() {
	start();
	return saverOn;
}

/** Turns Battery saver on or off, and saves it. */
export function setBatterySaver(on) {
	start();
	try {
		localStorage.setItem(SAVER_KEY, on ? '1' : '0');
	} catch {
		// Private mode can refuse storage. The setting still works until the page closes.
	}
	applySaver(Boolean(on));
}

/** Runs `fn(on)` each time Battery saver changes. Returns a function that stops it. */
export function onBatterySaver(fn) {
	start();
	saverListeners.add(fn);
	return () => saverListeners.delete(fn);
}

start();
