// A fake web page for the tests, so the real page code runs in Node: the main loop, the touch and the drawing.
// It has no pictures and no layout. The clock stands still until run() moves it on, so a test takes no real time.
//
// Import it before any page code, then call openGame(). Each test file has its own page.

const START_MS = 1000;
const FRAME_MS = 1000 / 60;
const CANVAS_SIZE = { left: 0, top: 0, width: 390, height: 600, right: 390, bottom: 600 };

let now = START_MS;
let nextId = 0;
const timers = new Map(); // id: { run, at }
const frames = new Map(); // id: the function that waits for the next frame

// ---- the clock ----

function addTimer(run, ms = 0) {
	timers.set(++nextId, { run, at: now + ms });
	return nextId;
}

function addInterval(run, ms) {
	const id = ++nextId;
	const repeat = () => {
		timers.set(id, { run: repeat, at: now + ms });
		run();
	};
	timers.set(id, { run: repeat, at: now + ms });
	return id;
}

function addFrame(run) {
	frames.set(++nextId, run);
	return nextId;
}

function runDueTimers() {
	for (const [id, timer] of [...timers]) {
		if (timer.at > now) continue;
		timers.delete(id);
		timer.run();
	}
}

function runFrames() {
	const due = [...frames.values()];
	frames.clear();
	for (const run of due) run(now);
}

/** Lets promises go on, as a browser does between two frames. */
const letPromisesRun = () => new Promise((resolve) => setImmediate(resolve));

/** Lets this many seconds pass. */
export async function run(seconds) {
	const end = now + seconds * 1000;
	while (now < end) {
		now += FRAME_MS;
		runDueTimers();
		runFrames();
		await letPromisesRun();
	}
}

// ---- elements ----

/** The canvas calls go here, as [name, ...numbers and texts]. Set it to watch the drawing. */
export const watch = { canvasCall: null };

const isDrawn = (value) => typeof value === 'number' || typeof value === 'string';

function fakeContext() {
	const values = {};
	return new Proxy(values, {
		get(_, name) {
			if (name in values) return values[name];
			return (...args) => {
				watch.canvasCall?.([name, ...args.filter(isDrawn)]);
				if (name === 'measureText') return { width: String(args[0]).length * 8 };
				return { addColorStop() {} };
			};
		},
		set(_, name, value) {
			values[name] = value;
			watch.canvasCall?.([name, isDrawn(value) ? value : '']);
			return true;
		},
	});
}

function fakeListeners() {
	const byType = {};
	return {
		addEventListener: (type, listener) => (byType[type] ??= []).push(listener),
		removeEventListener() {},
		send: (type, event) => (byType[type] ?? []).forEach((listener) => listener(event)),
	};
}

function fakeClassList() {
	const names = new Set();
	return {
		add: (name) => names.add(name),
		remove: (name) => names.delete(name),
		contains: (name) => names.has(name),
		toggle: (name, isOn = !names.has(name)) => (isOn ? names.add(name) : names.delete(name)),
	};
}

const NOTHING = ['append', 'prepend', 'appendChild', 'remove', 'after', 'before', 'replaceChildren', 'insertAdjacentHTML', 'setAttribute', 'removeAttribute', 'toggleAttribute', 'setPointerCapture', 'focus', 'blur', 'click'];

function fakeElement(id = '') {
	const context = fakeContext();
	return {
		id,
		hidden: false,
		textContent: '',
		innerHTML: '',
		dataset: {},
		children: [],
		isConnected: true,
		style: { setProperty() {}, getPropertyValue: () => '0' },
		classList: fakeClassList(),
		...fakeListeners(),
		...Object.fromEntries(NOTHING.map((name) => [name, () => {}])),
		getContext: () => context,
		getBoundingClientRect: () => CANVAS_SIZE,
		toDataURL: () => '',
		getAttribute: () => null,
		hasAttribute: () => false,
		contains: () => false,
		closest: () => null,
		querySelector: () => fakeElement(),
		querySelectorAll: () => [],
		get firstElementChild() {
			return fakeElement();
		},
	};
}

const elements = {};
/** The element with this id. The fake page has every id that the code asks for. */
export const elementById = (id) => (elements[id] ??= fakeElement(id));

// ---- the globals of a browser ----

const windowListeners = fakeListeners();
const fakeDocument = Object.assign(fakeElement('document'), {
	getElementById: elementById,
	createElement: () => fakeElement(),
	body: fakeElement('body'),
	head: fakeElement('head'),
	documentElement: fakeElement('html'),
	visibilityState: 'visible',
	activeElement: null,
	fonts: null,
});

class FakeObserver {
	observe() {}
	disconnect() {}
}

const define = (name, value) => Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });

define('window', globalThis);
define('document', fakeDocument);
define('performance', { now: () => now });
define('navigator', { userAgent: 'test', platform: 'test', maxTouchPoints: 0 });
define('location', { href: 'http://game.test/', search: '', hash: '', hostname: 'game.test', pathname: '/' });
define('localStorage', { getItem: () => null, setItem() {}, removeItem() {} });
define('matchMedia', () => ({ matches: false, addEventListener() {} }));
define('getComputedStyle', () => ({ getPropertyValue: () => '' }));
define('devicePixelRatio', 2);
define('IntersectionObserver', FakeObserver);
define('ResizeObserver', FakeObserver);
define('addEventListener', windowListeners.addEventListener);
define('removeEventListener', windowListeners.removeEventListener);
define('requestAnimationFrame', addFrame);
define('cancelAnimationFrame', (id) => frames.delete(id));
define('setTimeout', addTimer);
define('clearTimeout', (id) => timers.delete(id));
define('setInterval', addInterval);
define('clearInterval', (id) => timers.delete(id));

// ---- the player ----

/** Sends an event to an element, and to the window first, as a real page does. */
function send(target, type, values) {
	const event = { type, timeStamp: now, preventDefault() {}, ...values };
	windowListeners.send(type, event);
	target.send(type, event);
}

const pointerEvent = ({ x, y }, id) => ({ clientX: x, clientY: y, pointerId: id, pointerType: 'touch', isPrimary: id === 1, buttons: 1 });

/** A finger on the canvas. Points are in canvas pixels. */
export const finger = {
	down: (point, id = 1) => send(elementById('stage'), 'pointerdown', pointerEvent(point, id)),
	move: (point, id = 1) => send(elementById('stage'), 'pointermove', pointerEvent(point, id)),
	up: (point, id = 1) => send(elementById('stage'), 'pointerup', pointerEvent(point, id)),
};

/** Presses a key. */
export const pressKey = (key) => send(fakeDocument, 'keydown', { key, code: '' });

/** Taps a button of the page, by its data-action. data holds its other data attributes. */
export function tapButton(action, data = {}) {
	const button = Object.assign(fakeElement(), { dataset: { action, ...data } });
	send(elementById('app'), 'click', { target: { closest: () => button } });
}

/** Holds down one of the buttons of Kerfloat: 'left', 'right', 'turn', 'up' or 'hold'. */
export const holdSteerButton = (control) => send(elementById('rise-controls'), 'pointerdown', { target: { closest: () => ({ dataset: { steer: control } }) } });
export const letGoOfSteerButton = () => windowListeners.send('pointerup', { type: 'pointerup', timeStamp: now });

// ---- the game ----

/** Opens the game on the title screen, with every guide seen. Returns the live session and a counter of drawn frames. */
export async function openGame() {
	const { state, view } = await import('../src/js/play/session.js');
	const { store } = await import('../src/js/app/storage.js');
	store.guidesSeen = ['colors', 'lines', 'puzzle', 'rise'];
	store.hintDone = true;
	await import('../src/js/main.js');
	const drawn = { frames: 0 };
	const draw = view.draw.bind(view);
	view.draw = () => {
		drawn.frames++;
		draw();
	};
	/** The frames drawn in each second, over this many seconds. */
	const framesPerSecond = async (seconds) => {
		const before = drawn.frames;
		await run(seconds);
		return (drawn.frames - before) / seconds;
	};
	return { state, view, store, framesPerSecond };
}
