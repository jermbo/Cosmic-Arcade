/** Keyboard and gamepad input, turned into simple commands. */

import { isAsleep, onLife } from '@arcade/app-life';

export type Pad = 'up' | 'down' | 'left' | 'right' | 'a' | 'b' | 'x' | 'y' | 'lb' | 'rb' | 'select' | 'start';

const BUTTONS: [number, Pad][] = [
	[0, 'a'],
	[1, 'b'],
	[2, 'x'],
	[3, 'y'],
	[4, 'lb'],
	[5, 'rb'],
	[8, 'select'],
	[9, 'start'],
	[12, 'up'],
	[13, 'down'],
	[14, 'left'],
	[15, 'right'],
];
const DIRS: Pad[] = ['up', 'down', 'left', 'right'];

// ---------------------------------------------------------------- gamepad
//
// The Gamepad API has no "button pressed" event: the page has to look at the pad
// again and again. Looking every frame forever keeps the phone awake, so the poll
// slows down when the pad is still, and stops with no pad or in the background.

/** Held arrows repeat: the first repeat waits a little longer, so one press stays one step. */
const FIRST_REPEAT_MS = 320;
const REPEAT_MS = 110;
/** After the last change on the pad, look every frame this long (a player is using it). */
const AWAKE_MS = 4000;
/** A still pad is looked at this often. A first press after a pause waits at most this long. */
const REST_POLL_MS = 250;
/** After this long with no change, the pad is likely put down: look once a second. */
const DEEP_REST_AFTER_MS = 60000;
const DEEP_REST_POLL_MS = 1000;
/** A stick counts as pushed past this point. */
const STICK_DEADZONE = 0.5;

interface PadListener {
	onPad: (cmd: Pad) => void;
	onConnect?: () => void;
}

/** One poll for the whole game, however many screens listen. */
const padListeners = new Set<PadListener>();
const held = new Map<Pad, number>(); // a held command, and when it repeats next
let raf = 0;
let timer = 0;
let lastChange = 0; // when the set of held commands last changed
let lastDown = '';
let padEventsOn = false;

/** The commands held on every connected pad, or null when no pad is connected. */
function readPads(): Set<Pad> | null {
	const pads = (navigator.getGamepads?.() ?? []).filter((gp) => gp !== null);
	if (!pads.length) return null;
	const down = new Set<Pad>();
	for (const gp of pads) {
		for (const [i, cmd] of BUTTONS) if (gp.buttons[i]?.pressed) down.add(cmd);
		const [ax = 0, ay = 0] = gp.axes;
		if (ax < -STICK_DEADZONE) down.add('left');
		if (ax > STICK_DEADZONE) down.add('right');
		if (ay < -STICK_DEADZONE) down.add('up');
		if (ay > STICK_DEADZONE) down.add('down');
	}
	return down;
}

/** Sends a command to each screen still listening (a press can close a screen). */
function tell(cmd: Pad) {
	for (const l of [...padListeners]) if (padListeners.has(l)) l.onPad(cmd);
}

/** Sends new presses, and repeats for held arrows. */
function press(down: Set<Pad>, now: number) {
	for (const cmd of down) {
		const next = held.get(cmd);
		if (next === undefined) {
			held.set(cmd, now + FIRST_REPEAT_MS);
			tell(cmd);
		} else if (DIRS.includes(cmd) && now >= next) {
			held.set(cmd, now + REPEAT_MS);
			tell(cmd);
		}
	}
	for (const cmd of [...held.keys()]) if (!down.has(cmd)) held.delete(cmd);
}

function poll() {
	raf = 0;
	timer = 0;
	if (isAsleep() || !padListeners.size) return;
	const down = readPads();
	if (!down) return stopPoll(); // the last pad is gone: nothing to look at
	const now = performance.now();
	const key = [...down].sort().join();
	if (key !== lastDown) {
		lastDown = key;
		lastChange = now;
	}
	press(down, now);
	// Every frame while held (for the repeat timing) or just used; slower when still.
	const still = now - lastChange;
	if (down.size || still < AWAKE_MS) raf = requestAnimationFrame(poll);
	else timer = window.setTimeout(poll, still < DEEP_REST_AFTER_MS ? REST_POLL_MS : DEEP_REST_POLL_MS);
}

function stopPoll() {
	cancelAnimationFrame(raf);
	clearTimeout(timer);
	raf = 0;
	timer = 0;
	held.clear();
	lastDown = '';
}

/** Starts looking at the pad every frame again (a pad came, or the game came back). */
function wakePoll() {
	stopPoll();
	lastChange = performance.now();
	poll();
}

function listenPadEvents() {
	if (padEventsOn) return;
	padEventsOn = true;
	window.addEventListener('gamepadconnected', () => {
		for (const l of [...padListeners]) l.onConnect?.();
		wakePoll();
	});
	window.addEventListener('gamepaddisconnected', () => {
		if (!readPads()) stopPoll();
	});
	onLife((asleep) => (asleep ? stopPoll() : padListeners.size && wakePoll()));
}

/** Calls `onPad` for each gamepad press. Arrows repeat while held. Returns a stop function. */
export function listenGamepad(onPad: (cmd: Pad) => void, onConnect?: () => void) {
	listenPadEvents();
	const listener: PadListener = { onPad, onConnect };
	padListeners.add(listener);
	if (readPads()) {
		onConnect?.();
		if (!raf && !timer) wakePoll();
	}
	return () => {
		padListeners.delete(listener);
		if (!padListeners.size) stopPoll();
	};
}

/** Calls `onKey` for each key press on the window. Returns a stop function. */
export function listenKeys(onKey: (e: KeyboardEvent) => void) {
	window.addEventListener('keydown', onKey);
	return () => window.removeEventListener('keydown', onKey);
}

/**
 * Moves focus to the nearest button in a direction, inside the top layer
 * (the open dialog, or else the screen). Used by the gamepad and arrow keys in menus.
 */
export function moveFocus(dir: 'up' | 'down' | 'left' | 'right') {
	const layers = document.querySelectorAll<HTMLElement>('[data-layer]');
	const root = layers[layers.length - 1] ?? document.body;
	const items = [...root.querySelectorAll<HTMLElement>('button:not([disabled]), a[href], input, [tabindex="0"]')].filter((el) => el.offsetParent !== null);
	if (!items.length) return;
	const current = document.activeElement as HTMLElement | null;
	if (!current || !root.contains(current)) {
		items[0].focus();
		return;
	}
	const a = current.getBoundingClientRect();
	const ax = a.left + a.width / 2;
	const ay = a.top + a.height / 2;
	let best: HTMLElement | null = null;
	let bestScore = Infinity;
	for (const el of items) {
		if (el === current) continue;
		const b = el.getBoundingClientRect();
		const dx = b.left + b.width / 2 - ax;
		const dy = b.top + b.height / 2 - ay;
		const along = dir === 'left' ? -dx : dir === 'right' ? dx : dir === 'up' ? -dy : dy;
		const across = dir === 'left' || dir === 'right' ? Math.abs(dy) : Math.abs(dx);
		if (along <= 4) continue;
		const score = along + across * 2.5;
		if (score < bestScore) {
			bestScore = score;
			best = el;
		}
	}
	best?.focus();
}
