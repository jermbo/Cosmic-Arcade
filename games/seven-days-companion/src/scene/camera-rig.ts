// The camera of the 3D view. It has no fixed middle: it turns around what the player points at, and it goes everywhere.
// Only the numbers are here. `camera-input.ts` listens to the mouse and the fingers, and `base-scene.ts` draws.
import { Euler, Plane, Raycaster, Vector2, Vector3 } from 'three';
import type { PerspectiveCamera, Ray } from 'three';
import type { ScreenPoint } from './scene-input.ts';

/** Where the camera is, and which way it looks. A yaw of 0 looks to the back of the plot, and a pitch below 0 looks down. */
export interface View {
	position: Vector3;
	yaw: number;
	pitch: number;
}

/** What the player points at. */
export interface Target {
	point: Vector3;
	isWall: boolean;
}

/** What the camera must know about the base. */
export interface Surroundings {
	/** The first thing on this line. Null for the sky. */
	hit: (ray: Ray) => Target | null;
	/** The middle of what is built. */
	middle: () => Vector3;
	/** The height of the ground under the camera. */
	groundAt: (x: number, z: number) => number;
	/** How far the camera can go from the middle of the plot. */
	farthest: () => number;
}

/** From the front corner, a little from above. */
export const CORNER = { yaw: 0.625, pitch: -0.44 };
export const STRAIGHT_DOWN = -Math.PI / 2;
const HIGHEST_PITCH = 1.3;
const ABOVE_GROUND = 0.5;
/** The camera never stops in front of a wall: it goes on as if the wall is this far away. */
const NEAREST = 2.5;
const FLY_SECONDS = 0.32;
/** From the eyes of the player to the outside is a long way. */
export const LONG_FLIGHT = 0.6;
/** How fast the wheel and the keys come to their goal. */
const ZOOM_EASE = 18;
const SPEED_EASE = 11;
const SPEED = { slowest: 7, fastest: 55, fastKey: 2.4 };
/** A line that goes down more than this can move over the ground. A flatter one goes to the horizon. */
const FLAT_LINE = 0.3;
const STEEP_LINE = 0.92;

const MIDDLE: ScreenPoint = { x: 0, y: 0 };
const UP = new Vector3(0, 1, 0);
const quarter = Math.PI / 2;
const eulerOf = (yaw: number, pitch: number) => new Euler(pitch, yaw, 0, 'YXZ');

export class CameraRig {
	private readonly camera: PerspectiveCamera;
	private readonly around: Surroundings;
	private readonly caster = new Raycaster();
	private yaw = CORNER.yaw;
	private pitch = CORNER.pitch;
	/** What a drag holds. It stays under the pointer. */
	private held: { point: Vector3; plane: Plane; farthest: number } | null = null;
	private zoom: { at: ScreenPoint; way: Vector3; reach: number; left: number } | null = null;
	private flight: { from: View; to: View; pivot: Vector3 | null; part: number; seconds: number } | null = null;
	private wish = new Vector3();
	private speed = new Vector3();
	/** The camera is in the eyes of the player. It looks around and stays there. */
	isStanding = false;
	/** No flights and no easing, for a player who wants less motion. */
	isCalm = false;
	/** The camera is at another place now. */
	onMove = () => {};
	/** The camera goes on by itself, so `step` must run. */
	onStart = () => {};

	constructor(camera: PerspectiveCamera, around: Surroundings) {
		this.camera = camera;
		this.around = around;
	}

	get view(): View {
		return { position: this.camera.position.clone(), yaw: this.yaw, pitch: this.pitch };
	}

	set view(view: View) {
		this.stop();
		this.place(view.position, view.yaw, view.pitch);
	}

	/** Where the camera is at the end of its flight. */
	get goal(): View {
		return this.flight?.to ?? this.view;
	}

	get isFromAbove(): boolean {
		return this.pitch < -1.45;
	}

	/** Ends everything that moves by itself. */
	stop() {
		this.held = this.zoom = this.flight = null;
		this.speed.set(0, 0, 0);
	}

	private place(position: Vector3, yaw: number, pitch: number) {
		this.yaw = yaw;
		this.pitch = Math.max(STRAIGHT_DOWN, Math.min(HIGHEST_PITCH, pitch));
		this.camera.position.copy(position);
		if (!this.isStanding) {
			this.camera.position.clampLength(0, this.around.farthest());
			const lowest = this.around.groundAt(this.camera.position.x, this.camera.position.z) + ABOVE_GROUND;
			this.camera.position.y = Math.max(lowest, this.camera.position.y);
		}
		this.camera.quaternion.setFromEuler(eulerOf(this.yaw, this.pitch));
		this.camera.updateMatrixWorld();
		this.onMove();
	}

	private moveBy(step: Vector3) {
		this.place(this.camera.position.clone().add(step), this.yaw, this.pitch);
	}

	rayAt({ x, y }: ScreenPoint): Ray {
		this.caster.setFromCamera(new Vector2(x, y), this.camera);
		return this.caster.ray.clone();
	}

	/** What is under a point of the screen. In the sky, it is the place next to the base. */
	targetAt(at: ScreenPoint): Target {
		const ray = this.rayAt(at);
		const hit = this.around.hit(ray);
		if (hit) return hit;
		const away = this.around.middle().sub(ray.origin).dot(ray.direction);
		return { point: ray.at(Math.max(NEAREST * 3, away), new Vector3()), isWall: false };
	}

	// ---------- Turn

	/** Turns around a point. The point stays where it is on the screen. */
	turn(pivot: Vector3, byYaw: number, byPitch: number) {
		const pitch = Math.max(STRAIGHT_DOWN, Math.min(HIGHEST_PITCH, this.pitch + byPitch));
		this.zoom = this.flight = null;
		this.place(this.placeAround(pivot, this.view, this.yaw + byYaw, pitch), this.yaw + byYaw, pitch);
	}

	/** Looks around from one place. */
	lookAround(byYaw: number, byPitch: number) {
		this.turn(this.camera.position.clone(), byYaw, byPitch);
	}

	private placeAround(pivot: Vector3, from: View, yaw: number, pitch: number): Vector3 {
		const arm = pivot.clone().sub(from.position);
		arm.applyEuler(new Euler(0, -from.yaw, 0)).applyEuler(new Euler(-from.pitch, 0, 0)).applyEuler(eulerOf(yaw, pitch));
		return pivot.clone().sub(arm);
	}

	// ---------- Move

	/** Takes hold of what is under the pointer. The ground slides over the ground, and a wall also goes up and down. */
	grab(at: ScreenPoint) {
		if (this.isStanding) return;
		this.stop();
		const { point, isWall } = this.targetAt(at);
		const { origin, direction } = this.rayAt(at);
		const steepness = Math.abs(direction.y);
		const isUpright = steepness < FLAT_LINE || (isWall && steepness < STEEP_LINE);
		const normal = isUpright ? new Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw)) : UP;
		this.held = { point, plane: new Plane().setFromNormalAndCoplanarPoint(normal, point), farthest: origin.distanceTo(point) * 4 };
	}

	/** Brings what the player holds under the pointer again. */
	dragTo(at: ScreenPoint) {
		if (!this.held) return;
		const { point, plane, farthest } = this.held;
		const ray = this.rayAt(at);
		const now = ray.intersectPlane(plane, new Vector3());
		if (now && now.distanceTo(ray.origin) < farthest) this.moveBy(point.clone().sub(now));
	}

	letGo() {
		this.held = null;
	}

	/** Two fingers do all of it at the same time. `scale` is above 1 when they go apart. */
	pinchTo(at: ScreenPoint, scale: number, twist: number) {
		if (!this.held) return;
		const { point } = this.held;
		const arm = this.camera.position.clone().sub(point);
		arm.setLength(Math.max(NEAREST, arm.length() / scale));
		this.place(point.clone().add(arm), this.yaw, this.pitch);
		if (twist) this.turn(point, twist, 0);
		this.dragTo(at);
	}

	// ---------- Zoom

	/** Goes to what is under the pointer, or away from it. `amount` is below 0 to come closer. */
	zoomAt(at: ScreenPoint, amount: number) {
		if (this.isStanding) return;
		this.flight = null;
		if (this.zoom?.at.x !== at.x || this.zoom.at.y !== at.y) {
			const { origin, direction } = this.rayAt(at);
			this.zoom = { at, way: direction, reach: this.targetAt(at).point.distanceTo(origin), left: this.zoom?.left ?? 0 };
		}
		this.zoom.left += amount;
		if (this.isCalm) this.stepZoom(1);
		else this.onStart();
	}

	private stepZoom(seconds: number) {
		const { zoom } = this;
		if (!zoom) return;
		const isLast = Math.abs(zoom.left) < 0.003 || this.isCalm;
		const part = isLast ? zoom.left : zoom.left * (1 - Math.exp(-seconds * ZOOM_EASE));
		const way = Math.max(NEAREST, zoom.reach) * (1 - Math.exp(part));
		zoom.left -= part;
		zoom.reach -= way;
		if (isLast) this.zoom = null;
		this.moveBy(zoom.way.clone().multiplyScalar(way));
	}

	// ---------- Fly with the keys

	/** `way` is to the right, up, and forward, from -1 to 1. It goes on until the next call. */
	fly(right: number, up: number, forward: number, isFast: boolean) {
		if (this.isStanding) return;
		const wish = new Vector3(right, up, -forward);
		if (wish.lengthSq()) {
			this.flight = null;
			const reach = this.targetAt(MIDDLE).point.distanceTo(this.camera.position);
			wish.normalize().multiplyScalar(Math.max(SPEED.slowest, Math.min(SPEED.fastest, reach * 0.8)) * (isFast ? SPEED.fastKey : 1));
		}
		this.wish = wish;
		this.onStart();
	}

	private stepSpeed(seconds: number): boolean {
		this.speed.lerp(this.wish, this.isCalm ? 1 : 1 - Math.exp(-seconds * SPEED_EASE));
		if (!this.wish.lengthSq() && this.speed.lengthSq() < 0.05) {
			this.speed.set(0, 0, 0);
			return false;
		}
		this.moveBy(this.speed.clone().multiplyScalar(seconds).applyAxisAngle(UP, this.yaw));
		return true;
	}

	// ---------- Flights to another view

	flyTo(to: View, seconds = FLY_SECONDS) {
		this.startFlight(to, null, seconds);
	}

	/** Goes to another angle, around the middle of the screen. */
	flyAround(yaw: number, pitch: number) {
		const pivot = this.flight?.pivot ?? this.targetAt(MIDDLE).point;
		this.startFlight({ position: this.placeAround(pivot, this.view, yaw, pitch), yaw, pitch }, pivot);
	}

	/** One step around the base, always to the same four corners and four sides. */
	turnStep(by: 1 | -1) {
		const eighth = quarter / 2;
		const at = (this.flight?.to.yaw ?? this.yaw) / eighth;
		const next = by > 0 ? Math.floor(at + 0.55) + 1 : Math.ceil(at - 0.55) - 1;
		this.flyAround(next * eighth, this.flight?.to.pitch ?? this.pitch);
	}

	lookFromAbove(isFromAbove: boolean) {
		const straight = Math.round(this.yaw / quarter) * quarter;
		if (isFromAbove) this.flyAround(straight, STRAIGHT_DOWN);
		else this.flyAround(straight + CORNER.yaw, CORNER.pitch);
	}

	private startFlight(to: View, pivot: Vector3 | null, seconds = FLY_SECONDS) {
		this.stop();
		if (this.isCalm) return this.place(to.position, to.yaw, to.pitch);
		const from = this.view;
		// The short way around.
		if (!pivot) from.yaw = to.yaw + Math.atan2(Math.sin(from.yaw - to.yaw), Math.cos(from.yaw - to.yaw));
		this.flight = { from, to, pivot, part: 0, seconds };
		this.onStart();
	}

	private stepFlight(seconds: number) {
		const { flight } = this;
		if (!flight) return;
		const { from, to, pivot } = flight;
		flight.part = Math.min(1, flight.part + seconds / flight.seconds);
		const eased = 1 - (1 - flight.part) ** 3;
		const yaw = from.yaw + (to.yaw - from.yaw) * eased;
		const pitch = from.pitch + (to.pitch - from.pitch) * eased;
		if (flight.part === 1) this.flight = null;
		this.place(pivot ? this.placeAround(pivot, from, yaw, pitch) : from.position.clone().lerp(to.position, eased), yaw, pitch);
	}

	/** Goes on with all that moves by itself. False when nothing does. */
	step(seconds: number): boolean {
		this.stepFlight(seconds);
		this.stepZoom(seconds);
		const isFlying = this.stepSpeed(seconds);
		return isFlying || this.zoom !== null || this.flight !== null;
	}
}
