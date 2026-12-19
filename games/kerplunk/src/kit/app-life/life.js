// Tells a game when it goes to the background (screen locked, app switched,
// tab hidden) and when it comes back. Phones keep a home-screen app's sound
// alive until it is closed, so every game stops its audio and timers here.
//
// Sleep comes from: visibilitychange (hidden), pagehide, freeze.
// Wake comes from: visibilitychange (visible), pageshow, resume.
// Each fires once per change, however many of those events arrive.

/** @type {Set<() => void>} */
const sleepers = new Set();
/** @type {Set<() => void>} */
const wakers = new Set();

let asleep = typeof document !== 'undefined' && document.visibilityState === 'hidden';
let listening = false;

function run(list) {
	for (const fn of [...list]) {
		try {
			fn();
		} catch (err) {
			console.error(err);
		}
	}
}

function sleep() {
	if (asleep) return;
	asleep = true;
	run(sleepers);
}

function wake() {
	if (!asleep || document.visibilityState === 'hidden') return;
	asleep = false;
	run(wakers);
}

function listen() {
	if (listening || typeof document === 'undefined') return;
	listening = true;
	document.addEventListener('visibilitychange', () => (document.visibilityState === 'hidden' ? sleep() : wake()));
	window.addEventListener('pagehide', sleep);
	window.addEventListener('pageshow', wake);
	document.addEventListener('freeze', sleep);
	document.addEventListener('resume', wake);
}

/** True while the game is in the background. */
export function isAsleep() {
	return asleep;
}

/** Runs `fn` each time the game goes to the background. Returns a function that stops it. */
export function onSleep(fn) {
	listen();
	sleepers.add(fn);
	return () => sleepers.delete(fn);
}

/** Runs `fn` each time the game comes back. Returns a function that stops it. */
export function onWake(fn) {
	listen();
	wakers.add(fn);
	return () => wakers.delete(fn);
}

/** Both at once: `fn(true)` on sleep, `fn(false)` on wake. Returns a function that stops both. */
export function onLife(fn) {
	const a = onSleep(() => fn(true));
	const b = onWake(() => fn(false));
	return () => {
		a();
		b();
	};
}

/**
 * Like setInterval, but stops while the game is in the background.
 * With `catchUp`, it runs once on wake if a turn was missed.
 * Returns a function that stops it for good.
 */
export function every(ms, fn, { catchUp = false } = {}) {
	let id = 0;
	let lastRun = Date.now();
	const tick = () => {
		lastRun = Date.now();
		fn();
	};
	const start = () => {
		if (!id) id = setInterval(tick, ms);
	};
	const stop = () => {
		clearInterval(id);
		id = 0;
	};
	const offSleep = onSleep(stop);
	const offWake = onWake(() => {
		if (catchUp && Date.now() - lastRun >= ms) tick();
		start();
	});
	if (!asleep) start();
	return () => {
		stop();
		offSleep();
		offWake();
	};
}

/**
 * Stops an AudioContext right away. A fade would need a timer, and the
 * phone can freeze the page before that timer runs, so the cut is instant.
 */
export function suspendContext(ctx) {
	if (ctx && ctx.state !== 'closed') void ctx.suspend().catch(() => {});
}

/**
 * Starts an AudioContext again, unless the game is in the background.
 * iPhones can leave it "interrupted" after a call or a lock, so any state
 * but running and closed gets a resume.
 */
export function resumeContext(ctx) {
	if (!ctx || asleep || ctx.state === 'running' || ctx.state === 'closed') return;
	void ctx.resume().catch(() => {});
}
