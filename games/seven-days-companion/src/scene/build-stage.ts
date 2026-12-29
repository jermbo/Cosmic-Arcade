// The 3D view of Build. Mouse: the left button works, the right button turns the view. Fingers: a tap works, a drag turns.
// A handle of the live part comes first, for both.
import { MOUSE, Vector3 } from 'three';
import type { Ray } from '../engine/aim.ts';
import { GROUND } from '../engine/grid.ts';
import { BaseScene } from './base-scene.ts';
import { LiveMarks } from './live-marks.ts';
import type { Grip, Handle, Handles, Ribbon } from './live-marks.ts';

/** How the player presses. */
export interface Press {
	isTouch: boolean;
	isShift: boolean;
	isAlt: boolean;
}

export interface StageEvents {
	/** True when a drag from here does something. Then the view does not turn. */
	press: (ray: Ray, how: Press) => boolean;
	drag: (ray: Ray, how: Press) => void;
	release: (isShift: boolean) => void;
	cancel: () => void;
	tap: (ray: Ray) => void;
	remove: (ray: Ray) => void;
	point: (ray: Ray | null) => void;
	/** A bend or the plus, which go over the ground. */
	take: (grip: Grip, ray: Ray) => void;
	carry: (ray: Ray, how: Press) => void;
	drop: (grip: Grip, hasMoved: boolean) => void;
	/** An arrow, which goes along its own line. `by` is in blocks. */
	pull: (grip: Grip, by: number, isDone: boolean) => void;
	/** The handle under the mouse. */
	hover: (grip: Grip | null) => void;
	/** True when a drag turns the view with the left button too. */
	isLooking: () => boolean;
}

interface Start {
	id: number;
	x: number;
	y: number;
	hasMoved: boolean;
}
type Job = Start & ({ kind: 'work' | 'tap' | 'remove' | 'turn' } | { kind: 'carry'; grip: Grip } | { kind: 'pull'; handle: Handle; from: number; by: number });

/** How far the pointer moves before it is a drag, and how close it must be to a handle, in pixels. */
const ROOM = { mouse: 4, finger: 9 };
const REACH = { mouse: 18, finger: 32 };
const FLY_MS = 320;
const CORNER_VIEW = new Vector3(0.62, 0.5, 0.86).normalize();
const TOP_VIEW = new Vector3(0, 1, 0.001).normalize();

export class BuildStage {
	readonly base: BaseScene;
	private readonly canvas: HTMLCanvasElement;
	private readonly events: StageEvents;
	private readonly marks = new LiveMarks();
	private readonly end = new AbortController();
	private job: Job | null = null;
	private hasTwoFingers = false;
	private height = 1;
	private flight = 0;

	constructor(canvas: HTMLCanvasElement, events: StageEvents) {
		this.canvas = canvas;
		this.events = events;
		this.base = new BaseScene(canvas);
		const { controls, scene } = this.base;
		controls.mouseButtons = { LEFT: null, MIDDLE: MOUSE.PAN, RIGHT: MOUSE.ROTATE };
		controls.zoomToCursor = true;
		controls.addEventListener('change', () => this.placeMarks());
		scene.add(this.marks.group);
		const { signal } = this.end;
		// On the parent and first, so this can decide before the camera gets the press.
		canvas.parentElement!.addEventListener('pointerdown', (event) => this.down(event), { capture: true, signal });
		canvas.addEventListener('pointermove', (event) => this.move(event), { signal });
		canvas.addEventListener('pointerup', (event) => this.up(event), { signal });
		canvas.addEventListener('pointercancel', (event) => event.pointerId === this.job?.id && this.dropJob(), { signal });
		canvas.addEventListener('pointerleave', () => this.leave(), { signal });
		canvas.addEventListener('contextmenu', (event) => event.preventDefault(), { signal });
	}

	setSize(width: number, height: number) {
		this.height = height || 1;
		this.base.setSize(width, height);
		this.placeMarks();
	}

	stop() {
		cancelAnimationFrame(this.flight);
		this.end.abort();
		this.base.stop();
	}

	mark(handles: Handles | null, color: string) {
		this.marks.show(handles, this.base.plotSize, color);
		this.placeMarks();
	}

	showRibbon(ribbon: Ribbon | null, color: string) {
		this.marks.showRibbon(ribbon, this.base.plotSize, color);
		this.base.draw();
	}

	private placeMarks() {
		this.marks.place(this.base.camera, this.height);
		this.base.draw();
	}

	// ---------- The camera

	/** Moves the camera over the base, or back to the usual corner. */
	lookAt(isFromAbove: boolean) {
		const { target, position } = this.base.view;
		const distance = position.distanceTo(target);
		const to = target.clone().addScaledVector(isFromAbove ? TOP_VIEW : CORNER_VIEW, distance);
		const time = matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : FLY_MS;
		const began = performance.now();
		const step = (now: number) => {
			const part = Math.min(1, Math.max(0, (now - began) / time));
			const at = position.clone().lerp(to, 1 - (1 - part) ** 3);
			at.sub(target).setLength(distance).add(target);
			this.base.view = { position: at, target };
			if (part < 1) this.flight = requestAnimationFrame(step);
		};
		cancelAnimationFrame(this.flight);
		this.flight = requestAnimationFrame(step);
	}

	// ---------- Where the pointer is

	private rayOf(event: PointerEvent): Ray {
		const box = this.canvas.getBoundingClientRect();
		return this.base.rayOf({ x: ((event.clientX - box.left) / box.width) * 2 - 1, y: 1 - ((event.clientY - box.top) / box.height) * 2 });
	}

	/** The nearest handle under the pointer. */
	private handleAt(event: PointerEvent): Handle | null {
		const box = this.canvas.getBoundingClientRect();
		let best: Handle | null = null;
		let nearest = event.pointerType === 'touch' ? REACH.finger : REACH.mouse;
		for (const handle of this.marks.handles) {
			if (!handle.mark.visible) continue;
			const at = handle.mark.position.clone().project(this.base.camera);
			const away = Math.hypot(((at.x + 1) / 2) * box.width - (event.clientX - box.left), ((1 - at.y) / 2) * box.height - (event.clientY - box.top));
			if (at.z < 1 && away < nearest) [best, nearest] = [handle, away];
		}
		return best;
	}

	/** How far along its line a handle is pulled, in blocks. */
	private along(event: PointerEvent, { origin, way }: Handle): number {
		const { from, way: line } = this.rayOf(event);
		const half = this.base.plotSize / 2;
		const eye = new Vector3(from[0] - half, from[2] - GROUND, from[1] - half);
		const look = new Vector3(line[0], line[2], line[1]).normalize();
		const between = origin.clone().sub(eye);
		const cos = way.dot(look);
		const space = 1 - cos * cos;
		return space < 0.001 ? 0 : (cos * look.dot(between) - way.dot(between)) / space;
	}

	// ---------- Down, move, up

	private down(event: PointerEvent) {
		if (event.target !== this.canvas) return;
		cancelAnimationFrame(this.flight);
		const isTouch = event.pointerType === 'touch';
		if (isTouch && !event.isPrimary) {
			this.hasTwoFingers = true;
			// The second finger zooms. A handle goes on with the first one.
			if (this.job?.kind !== 'pull' && this.job?.kind !== 'carry') this.dropJob();
			return;
		}
		this.hasTwoFingers = false;
		this.base.controls.enabled = true;
		this.base.controls.mouseButtons.LEFT = null;
		if (event.button !== 1) this.job = this.jobFor(event);
		if (this.job && ['work', 'carry', 'pull'].includes(this.job.kind)) {
			this.base.controls.enabled = false;
			this.canvas.setPointerCapture(event.pointerId);
		}
	}

	private jobFor(event: PointerEvent): Job {
		const isTouch = event.pointerType === 'touch';
		const start: Start = { id: event.pointerId, x: event.clientX, y: event.clientY, hasMoved: false };
		if (event.button === 2) return { ...start, kind: 'remove' };
		if (!isTouch && this.events.isLooking()) {
			this.base.controls.mouseButtons.LEFT = MOUSE.ROTATE;
			return { ...start, kind: 'turn' };
		}
		const handle = this.handleAt(event);
		if (handle && (handle.grip.kind === 'bend' || handle.grip.kind === 'plus')) {
			this.events.take(handle.grip, this.rayOf(event));
			return { ...start, kind: 'carry', grip: handle.grip };
		}
		if (handle) return { ...start, kind: 'pull', handle, from: this.along(event, handle), by: 0 };
		if (this.events.press(this.rayOf(event), howOf(event))) return { ...start, kind: 'work' };
		if (!isTouch) this.base.controls.mouseButtons.LEFT = MOUSE.ROTATE;
		return { ...start, kind: 'tap' };
	}

	private move(event: PointerEvent) {
		const { job } = this;
		if (!job) return this.hover(event);
		if (event.pointerId !== job.id) return;
		const room = event.pointerType === 'touch' ? ROOM.finger : ROOM.mouse;
		if (!job.hasMoved && Math.hypot(event.clientX - job.x, event.clientY - job.y) <= room) return;
		job.hasMoved = true;
		if (job.kind === 'work') this.events.drag(this.rayOf(event), howOf(event));
		else if (job.kind === 'carry') this.events.carry(this.rayOf(event), howOf(event));
		else if (job.kind === 'pull') this.pull(event, job);
		else this.events.point(null);
	}

	private pull(event: PointerEvent, job: Job & { kind: 'pull' }) {
		const { grip } = job.handle;
		const isLowFace = grip.kind === 'face' && grip.face[1] === '0';
		const by = Math.round(this.along(event, job.handle) - job.from) * (isLowFace ? -1 : 1);
		if (by === job.by) return;
		job.by = by;
		this.events.pull(grip, by, false);
	}

	private hover(event: PointerEvent) {
		if (event.pointerType === 'touch' || event.buttons) return;
		const handle = this.handleAt(event);
		this.canvas.classList.toggle('is-on-handle', handle !== null);
		this.events.hover(handle?.grip ?? null);
		this.events.point(handle || this.events.isLooking() ? null : this.rayOf(event));
	}

	private leave() {
		if (this.job) return;
		this.events.hover(null);
		this.events.point(null);
	}

	private up(event: PointerEvent) {
		const { job } = this;
		this.base.controls.enabled = true;
		if (!job || event.pointerId !== job.id) return;
		this.job = null;
		if (job.kind === 'work') this.events.release(event.shiftKey);
		else if (job.kind === 'carry') this.events.drop(job.grip, job.hasMoved);
		else if (job.kind === 'pull') job.hasMoved && this.events.pull(job.handle.grip, job.by, true);
		else if (job.hasMoved || this.hasTwoFingers) return;
		else if (job.kind === 'remove') this.events.remove(this.rayOf(event));
		else if (job.kind === 'tap') this.events.tap(this.rayOf(event));
	}

	private dropJob() {
		const { job } = this;
		this.job = null;
		this.base.controls.enabled = true;
		if (job?.kind === 'pull') this.events.pull(job.handle.grip, 0, true);
		else if (job?.kind === 'work' || job?.kind === 'carry') this.events.cancel();
	}
}

const howOf = ({ pointerType, shiftKey, altKey }: PointerEvent): Press => ({ isTouch: pointerType === 'touch', isShift: shiftKey, isAlt: altKey });
