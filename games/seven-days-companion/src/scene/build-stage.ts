// The 3D view of Build. The left button and a tap work on the base. What the base does not want goes to the camera.
// A handle of the live part comes first, for the mouse and for a finger.
import { Vector3 } from 'three';
import type { Ray } from '../engine/aim.ts';
import { GROUND } from '../engine/grid.ts';
import { BaseScene } from './base-scene.ts';
import { cameraJobOf, listenToCamera } from './camera-input.ts';
import { LiveMarks } from './live-marks.ts';
import type { Grip, Handle, Handles, Ribbon } from './live-marks.ts';
import { isRightButton, pointOn, ROOM } from './scene-input.ts';

/** How the player presses. */
export interface Press {
	isTouch: boolean;
	isShift: boolean;
	isAlt: boolean;
}

export interface StageEvents {
	/** True when a drag from here does something. Then the camera stays where it is. */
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
	/** True in free move: the left button is for the camera too. */
	isFree: () => boolean;
	/** True when one finger moves the view, and does not turn it. */
	fingerMoves: () => boolean;
	/** The camera moved. */
	moved: () => void;
}

interface Start {
	id: number;
	x: number;
	y: number;
	hasMoved: boolean;
}
type Job = Start & ({ kind: 'work' | 'tap' | 'remove' | 'look' } | { kind: 'carry'; grip: Grip } | { kind: 'pull'; handle: Handle; from: number; by: number });

/** How close the pointer must be to a handle, in pixels. */
const REACH = { mouse: 18, finger: 32 };
/** These hold a part of the base, so the camera waits. */
const HOLDING = new Set<Job['kind']>(['work', 'carry', 'pull']);

export class BuildStage {
	readonly base: BaseScene;
	private readonly canvas: HTMLCanvasElement;
	private readonly events: StageEvents;
	private readonly marks = new LiveMarks();
	private readonly end = new AbortController();
	private job: Job | null = null;
	private hasTwoFingers = false;
	private height = 1;

	constructor(canvas: HTMLCanvasElement, events: StageEvents) {
		this.canvas = canvas;
		this.events = events;
		this.base = new BaseScene(canvas);
		this.base.scene.add(this.marks.group);
		this.base.onMove = () => {
			this.placeMarks();
			events.moved();
		};
		const { signal } = this.end;
		// On the parent and first, so this can decide before the camera gets the press.
		canvas.parentElement!.addEventListener('pointerdown', (event) => this.down(event), { capture: true, signal });
		canvas.addEventListener('pointermove', (event) => this.move(event), { signal });
		canvas.addEventListener('pointerup', (event) => this.up(event), { signal });
		canvas.addEventListener('pointercancel', (event) => event.pointerId === this.job?.id && this.dropJob(), { signal });
		canvas.addEventListener('pointerleave', () => this.leave(), { signal });
		const stopCamera = listenToCamera(canvas, this.base, { jobFor: (event) => (this.isHolding ? null : cameraJobOf(event, events.fingerMoves())), canPinch: () => !this.isHolding });
		signal.addEventListener('abort', stopCamera);
	}

	setSize(width: number, height: number) {
		this.height = height || 1;
		this.base.setSize(width, height);
		this.placeMarks();
	}

	stop() {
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

	// ---------- Where the pointer is

	private get isHolding(): boolean {
		return this.job !== null && HOLDING.has(this.job.kind);
	}

	private rayOf(event: PointerEvent): Ray {
		return this.base.rayOf(pointOn(this.canvas, event));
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
		const isTouch = event.pointerType === 'touch';
		if (isTouch && !event.isPrimary) {
			this.hasTwoFingers = true;
			// The second finger zooms. A handle goes on with the first one.
			if (this.job?.kind !== 'pull' && this.job?.kind !== 'carry') this.dropJob();
			return;
		}
		this.hasTwoFingers = false;
		if (event.button !== 1) this.job = this.jobFor(event);
		if (this.isHolding) this.canvas.setPointerCapture(event.pointerId);
	}

	private jobFor(event: PointerEvent): Job {
		const isTouch = event.pointerType === 'touch';
		const start: Start = { id: event.pointerId, x: event.clientX, y: event.clientY, hasMoved: false };
		if (!isTouch && this.events.isFree()) return { ...start, kind: 'look' };
		if (isRightButton(event)) return { ...start, kind: 'remove' };
		const handle = this.handleAt(event);
		if (handle && (handle.grip.kind === 'bend' || handle.grip.kind === 'plus')) {
			this.events.take(handle.grip, this.rayOf(event));
			return { ...start, kind: 'carry', grip: handle.grip };
		}
		if (handle) return { ...start, kind: 'pull', handle, from: this.along(event, handle), by: 0 };
		if (this.events.press(this.rayOf(event), howOf(event))) return { ...start, kind: 'work' };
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
		this.events.point(handle || this.events.isFree() ? null : this.rayOf(event));
	}

	private leave() {
		if (this.job) return;
		this.events.hover(null);
		this.events.point(null);
	}

	private up(event: PointerEvent) {
		const { job } = this;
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
		if (job?.kind === 'pull') this.events.pull(job.handle.grip, 0, true);
		else if (job?.kind === 'work' || job?.kind === 'carry') this.events.cancel();
	}
}

const howOf = ({ pointerType, shiftKey, altKey }: PointerEvent): Press => ({ isTouch: pointerType === 'touch', isShift: shiftKey, isAlt: altKey });
