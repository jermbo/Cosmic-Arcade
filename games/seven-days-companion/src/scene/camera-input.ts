// The mouse and the fingers on the camera.
// Mouse: the right button turns, the middle button moves, and the wheel zooms. Shift changes turn into move, and move into turn.
// Fingers: one finger turns, or moves when the player chose that. Two fingers move, zoom and turn at the same time.
import type { Vector3 } from 'three';
import type { BaseScene } from './base-scene.ts';
import { isRightButton, pointOn, ROOM } from './scene-input.ts';
import type { ScreenPoint } from './scene-input.ts';

export type CameraJob = 'turn' | 'move';

export interface CameraRules {
	/** What a drag from here does. Null when the drag is for the base. */
	jobFor: (event: PointerEvent) => CameraJob | null;
	/** False while a finger holds something of the base. */
	canPinch: () => boolean;
}

/** Radians for each pixel. */
const TURN = { mouse: 0.0062, touch: 0.0085, eyes: 0.0035 };
/** How much closer for each pixel of the wheel. A pinch on a trackpad sends small numbers. */
const WHEEL = { scroll: 0.0014, pinch: 0.011, most: 0.35 };
const LINE_HEIGHT = 16;
/** Two fingers always turn a little by accident. Only more than this counts. */
const TWIST_ROOM = 0.14;

interface Finger {
	x: number;
	y: number;
}
type Drag = { id: number; start: Finger; last: Finger; hasMoved: boolean; job: CameraJob; pivot: Vector3 };
type Pinch = { spread: number; angle: number; twist: number; isTurning: boolean };

/** The job of a drag that no part of the base wants. */
export function cameraJobOf(event: PointerEvent, fingerMoves: boolean): CameraJob {
	if (event.pointerType === 'touch') return fingerMoves ? 'move' : 'turn';
	const turns = isRightButton(event);
	return turns !== event.shiftKey ? 'turn' : 'move';
}

export function listenToCamera(canvas: HTMLCanvasElement, scene: BaseScene, { jobFor, canPinch }: CameraRules): () => void {
	const { rig } = scene;
	const end = new AbortController();
	const fingers = new Map<number, Finger>();
	let drag: Drag | null = null;
	let pinch: Pinch | null = null;

	const placeOf = ({ clientX, clientY }: { clientX: number; clientY: number }): Finger => ({ x: clientX, y: clientY });
	const screenOf = ({ x, y }: Finger): ScreenPoint => pointOn(canvas, { clientX: x, clientY: y });

	function down(event: PointerEvent) {
		if (event.pointerType === 'touch') {
			fingers.set(event.pointerId, placeOf(event));
			if (fingers.size > 1) return startPinch();
		} else if (drag) return;
		const job = jobFor(event);
		if (!job) return;
		if (event.button === 1) event.preventDefault();
		canvas.setPointerCapture(event.pointerId);
		const start = placeOf(event);
		drag = { id: event.pointerId, start, last: start, hasMoved: false, job, pivot: rig.targetAt(screenOf(start)).point };
	}

	function move(event: PointerEvent) {
		if (fingers.has(event.pointerId)) fingers.set(event.pointerId, placeOf(event));
		if (pinch) return movePinch(pinch);
		if (drag?.id === event.pointerId) moveDrag(drag, event);
	}

	function moveDrag(now: Drag, event: PointerEvent) {
		const place = placeOf(event);
		const isTouch = event.pointerType === 'touch';
		if (!now.hasMoved) {
			if (Math.hypot(place.x - now.start.x, place.y - now.start.y) <= (isTouch ? ROOM.finger : ROOM.mouse)) return;
			now.hasMoved = true;
			if (now.job === 'move') rig.grab(screenOf(now.start));
		}
		const [dx, dy] = [place.x - now.last.x, place.y - now.last.y];
		now.last = place;
		if (rig.isStanding) rig.lookAround(dx * TURN.eyes, dy * TURN.eyes);
		else if (now.job === 'move') rig.dragTo(screenOf(place));
		else {
			const speed = isTouch ? TURN.touch : TURN.mouse;
			rig.turn(now.pivot, -dx * speed, -dy * speed);
			scene.showPivot(now.pivot);
		}
	}

	function endDrag() {
		drag = null;
		rig.letGo();
		scene.showPivot(null);
	}

	// ---------- Two fingers

	const pair = (): [Finger, Finger] => {
		const [a, b] = fingers.values();
		return [a, b];
	};
	const between = ([a, b]: [Finger, Finger]): ScreenPoint => screenOf({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
	const spreadOf = ([a, b]: [Finger, Finger]) => Math.max(20, Math.hypot(b.x - a.x, b.y - a.y));
	const angleOf = ([a, b]: [Finger, Finger]) => Math.atan2(b.y - a.y, b.x - a.x);

	function startPinch() {
		if (fingers.size !== 2 || rig.isStanding || !canPinch()) return;
		endDrag();
		rig.grab(between(pair()));
		pinch = { spread: spreadOf(pair()), angle: angleOf(pair()), twist: 0, isTurning: false };
	}

	function movePinch(now: Pinch) {
		const both = pair();
		const [spread, angle] = [spreadOf(both), angleOf(both)];
		const by = Math.atan2(Math.sin(angle - now.angle), Math.cos(angle - now.angle));
		now.twist += by;
		now.isTurning ||= Math.abs(now.twist) > TWIST_ROOM;
		rig.pinchTo(between(both), spread / now.spread, now.isTurning ? by : 0);
		[now.spread, now.angle] = [spread, angle];
	}

	function up(event: PointerEvent) {
		fingers.delete(event.pointerId);
		// The finger that stays does nothing until it comes down again, so the view does not jump.
		if (pinch && fingers.size < 2) {
			pinch = null;
			rig.letGo();
		}
		if (drag?.id === event.pointerId) endDrag();
	}

	function wheel(event: WheelEvent) {
		event.preventDefault();
		const pixels = event.deltaY * (event.deltaMode === WheelEvent.DOM_DELTA_LINE ? LINE_HEIGHT : 1);
		const amount = pixels * (event.ctrlKey ? WHEEL.pinch : WHEEL.scroll);
		rig.zoomAt(pointOn(canvas, event), Math.max(-WHEEL.most, Math.min(WHEEL.most, amount)));
	}

	const { signal } = end;
	canvas.addEventListener('pointerdown', down, { signal });
	canvas.addEventListener('pointermove', move, { signal });
	canvas.addEventListener('pointerup', up, { signal });
	canvas.addEventListener('pointercancel', up, { signal });
	canvas.addEventListener('wheel', wheel, { signal, passive: false });
	canvas.addEventListener('contextmenu', (event) => event.preventDefault(), { signal });
	return () => end.abort();
}
