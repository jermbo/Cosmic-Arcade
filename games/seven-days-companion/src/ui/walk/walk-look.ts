// Looking around in walk mode.
// Mouse: the view catches it, as in a game. Some browsers never allow that. Then the view follows the mouse, and goes on turning at the side.
// Finger: a drag looks, and a tap goes there.
import type { Walker } from '../../scene/walker.ts';
import { ROOM } from '../../scene/scene-input.ts';

/** Radians for each pixel. */
const LOOK = { caught: 0.0023, free: 0.0042, finger: 0.0066 };
/** Some browsers send one very large step when the mouse is caught. */
const LARGEST_STEP = 160;
/** At the side of the view, the mouse has no room left. So the view turns by itself, faster near the edge. In radians for each second. */
const EDGE = { part: 0.2, right: 2.8, down: 1.5 };
/** After Escape, a browser waits a moment before it gives the mouse again. */
const TRY_AGAIN = [450, 900, 1500];
const LONGEST_TAP = 350;

export interface LookEvents {
	isPaused: () => boolean;
	/** 1 is normal. */
	speed: () => number;
	/** True when the mouse is caught. */
	caught: (isCaught: boolean) => void;
	/** The browser gave the mouse back to the player. */
	lost: () => void;
	/** A tap of a finger. */
	tap: (event: PointerEvent) => void;
}

interface Drag {
	id: number;
	x: number;
	y: number;
	startX: number;
	startY: number;
	at: number;
	isTap: boolean;
}

/** From -1 to 1: how deep the mouse is in the edge of the view. 0 is not at all. */
function edgeAt(place: number, size: number): number {
	const zone = size * EDGE.part;
	const depth = place < zone ? place / zone - 1 : place > size - zone ? (place - size) / zone + 1 : 0;
	return Math.max(-1, Math.min(1, depth));
}

export function listenToLook(layer: HTMLElement, walker: Walker, events: LookEvents): { catchMouse: () => void; letGo: () => void; stop: () => void } {
	const end = new AbortController();
	const { signal } = end;
	/** False when this browser never gives the mouse. */
	let canCatch = typeof layer.requestPointerLock === 'function';
	let isCaught = false;
	let mouse: { x: number; y: number } | null = null;
	let drag: Drag | null = null;
	let timer = 0;

	async function catchMouse(tries = 0) {
		clearTimeout(timer);
		if (!canCatch || isCaught || signal.aborted || events.isPaused()) return;
		try {
			await layer.requestPointerLock();
		} catch (problem) {
			if ((problem as Error).name === 'WrongDocumentError' || (problem as Error).name === 'NotSupportedError') canCatch = false;
			else if (tries < TRY_AGAIN.length) timer = window.setTimeout(() => void catchMouse(tries + 1), TRY_AGAIN[tries]);
		}
	}

	function down(event: PointerEvent) {
		if (events.isPaused() || (event.target as HTMLElement).closest('button')) return;
		if (event.pointerType === 'mouse') {
			if (event.button === 0) walker.useDoor();
			void catchMouse();
			return;
		}
		if (drag) return;
		const [x, y] = [event.clientX, event.clientY];
		drag = { id: event.pointerId, x, y, startX: x, startY: y, at: event.timeStamp, isTap: true };
		layer.setPointerCapture(event.pointerId);
	}

	function move(event: PointerEvent) {
		if (events.isPaused()) return;
		if (event.pointerType === 'mouse') moveMouse(event);
		else if (drag?.id === event.pointerId) moveFinger(drag, event);
	}

	function moveMouse(event: PointerEvent) {
		if (isCaught) {
			const speed = LOOK.caught * events.speed();
			if (Math.hypot(event.movementX, event.movementY) < LARGEST_STEP) walker.look(event.movementX * speed, event.movementY * speed);
			return;
		}
		const speed = LOOK.free * events.speed();
		if (mouse) walker.look((event.clientX - mouse.x) * speed, (event.clientY - mouse.y) * speed);
		mouse = { x: event.clientX, y: event.clientY };
		const box = layer.getBoundingClientRect();
		const isOnButton = (event.target as HTMLElement).closest('button') !== null;
		const [right, bottom] = isOnButton ? [0, 0] : [edgeAt(event.clientX - box.left, box.width), edgeAt(event.clientY - box.top, box.height)];
		walker.spin('mouse', right * Math.abs(right) * EDGE.right, bottom * Math.abs(bottom) * EDGE.down);
	}

	function moveFinger(now: Drag, event: PointerEvent) {
		if (Math.hypot(event.clientX - now.startX, event.clientY - now.startY) > ROOM.finger) now.isTap = false;
		const speed = LOOK.finger * events.speed();
		walker.look((event.clientX - now.x) * speed, (event.clientY - now.y) * speed);
		[now.x, now.y] = [event.clientX, event.clientY];
	}

	function up(event: PointerEvent) {
		if (drag?.id !== event.pointerId) return;
		const { isTap, at } = drag;
		drag = null;
		if (isTap && event.type === 'pointerup' && event.timeStamp - at < LONGEST_TAP) events.tap(event);
	}

	/** The mouse went to another place, so the view stands still. */
	function leave() {
		mouse = null;
		walker.spin('mouse', 0, 0);
	}

	function changeCatch() {
		const wasCaught = isCaught;
		isCaught = document.pointerLockElement === layer;
		leave();
		events.caught(isCaught);
		if (wasCaught && !isCaught) events.lost();
	}

	layer.addEventListener('pointerdown', down, { signal });
	layer.addEventListener('pointermove', move, { signal });
	layer.addEventListener('pointerup', up, { signal });
	layer.addEventListener('pointercancel', up, { signal });
	layer.addEventListener('pointerleave', leave, { signal });
	layer.addEventListener('contextmenu', (event) => event.preventDefault(), { signal });
	document.addEventListener('pointerlockchange', changeCatch, { signal });

	function letGo() {
		clearTimeout(timer);
		leave();
		if (document.pointerLockElement === layer) document.exitPointerLock();
	}

	return {
		catchMouse: () => void catchMouse(),
		letGo,
		stop() {
			end.abort();
			letGo();
		},
	};
}
