// The player on foot. It moves the body, opens the doors, and holds the camera at the eyes. It rests when nothing moves.
import { Vector3 } from 'three';
import { ARM, BODY } from '../config/body.ts';
import { hitOf } from '../engine/aim.ts';
import type { Ray } from '../engine/aim.ts';
import { stepBody } from '../engine/body.ts';
import type { Body, Wish } from '../engine/body.ts';
import { doorCells, isAwayFrom, isHatch, isInCell, pushedBy } from '../engine/doors.ts';
import { GROUND, indexOf, spotOf } from '../engine/grid.ts';
import type { Grid } from '../engine/grid.ts';
import type { BaseScene } from './base-scene.ts';
import { LONG_FLIGHT } from './camera-rig.ts';
import type { View } from './camera-rig.ts';
import type { SwingDoor } from './swing-door.ts';

/** What the hand of the player can open or close now. */
export interface DoorInReach {
	name: 'door' | 'hatch';
	isOpen: boolean;
}

export interface WalkReport {
	/** The layer of the feet. */
	layer: number;
	door: DoorInReach | null;
}

interface OpenDoor {
	cells: number[];
	swing: SwingDoor;
	/** A door closes by itself only after the player was near it. */
	wasNear: boolean;
}

/** A place to walk to without the stick. `stuck` counts the seconds without a way forward. */
interface Goal {
	x: number;
	y: number;
	stuck: number;
}

/** How fast the eyes follow the feet over a step, and the head when the knees bend. Without this, stairs shake the view. */
const EYE_EASE = 14;
const LOOK = { up: 1.3, down: -1.5 };
const LONGEST_FRAME = 0.05;
const STILL = 0.001;
/** A press on jump waits this long for the feet to land. */
const EARLY_JUMP = 0.13;
const GOAL = { near: 0.12, slow: 0.7, runFrom: 6, giveUp: 0.45 };

export class Walker {
	private readonly scene: BaseScene;
	private readonly grid: Grid;
	private body: Body;
	private yaw: number;
	private pitch = 0;
	/** How far the eyes are behind the head, up or down. */
	private lag = 0;
	/** The camera flies in from the view of the whole base. */
	private entry: { from: View; part: number } | null;
	private readonly doors = new Map<number, OpenDoor>();
	private readonly open = new Set<number>();
	private reach: number | null = null;
	private frame = 0;
	private before = 0;
	private hasLooked = true;
	private jumpAskedFor = 0;
	private wish = { right: 0, forward: 0 };
	private goal: Goal | null = null;
	/** The view turns by itself, in radians for each second: with the arrow keys, or with the mouse at the side of the screen. */
	private readonly spins = { keys: { right: 0, down: 0 }, mouse: { right: 0, down: 0 } };
	private isRunning = false;
	private isJumping = false;
	private isLow = false;
	/** Jumps up one block by itself. For a finger, which has enough to do. */
	hops = false;
	onReport = (_report: WalkReport) => {};
	/** The feet are on the floor again, this many blocks lower. */
	onFall = (_blocks: number) => {};

	constructor(scene: BaseScene, grid: Grid, start: Body) {
		this.scene = scene;
		this.grid = grid;
		this.body = start;
		const from = scene.view;
		this.yaw = from.yaw;
		this.entry = scene.rig.isCalm ? null : { from, part: 0 };
		scene.openEyes(this.entry ? from : this.eyes(), true);
		this.wake();
	}

	stop() {
		cancelAnimationFrame(this.frame);
		this.frame = -1;
		for (const { cells, swing } of this.doors.values()) this.scene.putDoorBack(cells, swing);
		this.scene.showGoal(null);
		this.scene.closeEyes(this.eyes().position);
	}

	/** The cell of the feet. */
	get cell(): number {
		const { x, y, z } = this.body;
		return indexOf(this.grid.size, Math.floor(x), Math.floor(y), Math.floor(z + 0.05));
	}

	// ---------- What the player wants

	/** Both from -1 to 1. */
	go(right: number, forward: number, isRunning = this.isRunning) {
		this.wish = { right, forward };
		this.isRunning = isRunning;
		if (right || forward) this.dropGoal();
		this.wake();
	}

	run(isRunning: boolean) {
		this.isRunning = isRunning;
	}

	jump(isDown: boolean) {
		this.isJumping = isDown;
		if (isDown) this.jumpAskedFor = EARLY_JUMP;
		this.wake();
	}

	duck(isLow: boolean) {
		this.isLow = isLow;
		this.wake();
	}

	look(right: number, down: number) {
		this.yaw -= right;
		this.pitch = Math.max(LOOK.down, Math.min(LOOK.up, this.pitch - down));
		this.hasLooked = true;
		this.wake();
	}

	/** Turns until the next call. */
	spin(by: 'keys' | 'mouse', right: number, down: number) {
		this.spins[by] = { right, down };
		if (right || down) this.wake();
	}

	/** Everything the player held is loose again. */
	letGo() {
		this.go(0, 0, false);
		this.jump(false);
		this.jumpAskedFor = 0;
		this.duck(false);
		this.spin('keys', 0, 0);
		this.spin('mouse', 0, 0);
		this.dropGoal();
	}

	/** A tap on what the player sees: a door in reach opens or closes, and to all else they walk. */
	tap(ray: Ray) {
		const hit = hitOf(this.grid, ray);
		if (!hit) return;
		if (this.isDoorInReach(hit.index)) return this.turnDoor(hit.index);
		const cell = hit.next ?? hit.index;
		const { x, y } = spotOf(this.grid.size, cell);
		this.goal = { x: x + 0.5, y: y + 0.5, stuck: 0 };
		this.scene.showGoal(cell);
		this.wake();
	}

	private dropGoal() {
		if (this.goal) this.scene.showGoal(null);
		this.goal = null;
	}

	/** Opens or closes the door in front of the hand. */
	useDoor() {
		if (this.reach !== null) this.turnDoor(this.reach);
	}

	private turnDoor(index: number) {
		const cells = doorCells(this.grid, index);
		const door = this.doors.get(cells[0]);
		if (!door?.swing.isOpen) this.openDoor(cells);
		else if (!cells.some((cell) => isInCell(this.grid.size, this.body, cell))) this.closeDoor(door);
		this.hasLooked = true;
		this.wake();
	}

	// ---------- The loop

	private wake() {
		if (this.frame) return;
		this.before = performance.now();
		this.frame = requestAnimationFrame(this.tick);
	}

	private readonly tick = (now: number) => {
		const seconds = Math.max(STILL, Math.min(LONGEST_FRAME, (now - this.before) / 1000));
		this.before = now;
		const goesOn = this.step(seconds);
		// `stop` can come from a report in this step.
		if (this.frame !== -1) this.frame = goesOn ? requestAnimationFrame(this.tick) : 0;
	};

	private step(seconds: number): boolean {
		const isSpinning = this.stepSpin(seconds);
		const wish = this.goal ? this.wishToGoal(this.goal) : this.wishOnPlan();
		for (const index of pushedBy(this.grid, this.body, wish)) this.openDoor(doorCells(this.grid, index));
		const last = this.body;
		this.body = stepBody(this.grid, last, wish, seconds, this.open);
		this.jumpAskedFor = this.body.speedUp > 0 ? 0 : Math.max(0, this.jumpAskedFor - seconds);
		this.watchGoal(last, seconds);
		this.followHead(last, seconds);
		const isEntering = this.stepEntry(seconds);
		const isSwinging = this.stepDoors(seconds);
		const hasMoved = last.x !== this.body.x || last.y !== this.body.y || last.z !== this.body.z || this.lag !== 0;
		if (hasMoved || this.hasLooked || isEntering) this.showEyes();
		else if (isSwinging) this.scene.draw();
		if (this.body.fell > 0) this.onFall(this.body.fell);
		return hasMoved || isEntering || isSwinging || isSpinning || this.goal !== null || this.body.state === 'air' || wish.isJumping || Boolean(wish.x || wish.y);
	}

	private stepSpin(seconds: number): boolean {
		const { keys, mouse } = this.spins;
		const [right, down] = [keys.right + mouse.right, keys.down + mouse.down];
		if (!right && !down) return false;
		this.look(right * seconds, down * seconds);
		return true;
	}

	/** True while the camera flies in. The player can already walk and look. */
	private stepEntry(seconds: number): boolean {
		if (!this.entry) return false;
		this.entry.part += seconds / LONG_FLIGHT;
		if (this.entry.part >= 1) this.entry = null;
		this.hasLooked = true;
		return true;
	}

	private showEyes() {
		this.hasLooked = false;
		this.scene.rig.view = this.viewNow();
		this.reach = this.doorInReach();
		const index = this.reach;
		const door = index === null ? null : { name: isHatch(this.grid.cells[index]) ? ('hatch' as const) : ('door' as const), isOpen: this.open.has(index) };
		this.onReport({ layer: Math.floor(this.body.z + 0.05), door });
	}

	private viewNow(): View {
		const eyes = this.eyes();
		if (!this.entry) return eyes;
		const { from, part } = this.entry;
		const eased = 1 - (1 - part) ** 3;
		return { position: from.position.clone().lerp(eyes.position, eased), yaw: eyes.yaw, pitch: from.pitch + (eyes.pitch - from.pitch) * eased };
	}

	/** A step of the feet and a bend of the knees are sudden, and the eyes come after them. In the air, all goes together. */
	private followHead(last: Body, seconds: number) {
		const isOnFeet = last.state === 'ground' && this.body.state === 'ground';
		if (isOnFeet) this.lag += last.z - this.body.z;
		this.lag += last.height - this.body.height;
		this.lag *= Math.exp(-seconds * EYE_EASE);
		if (Math.abs(this.lag) < STILL) this.lag = 0;
	}

	private wishOnPlan(): Wish {
		const { right, forward } = this.wish;
		const long = Math.max(1, Math.hypot(right, forward));
		const [sin, cos] = [Math.sin(this.yaw), Math.cos(this.yaw)];
		return { ...this.wishOfLegs(), x: (cos * right - sin * forward) / long, y: (-sin * right - cos * forward) / long };
	}

	private wishOfLegs() {
		return { isRunning: this.isRunning, isJumping: this.isJumping || this.jumpAskedFor > 0, isLow: this.isLow, hops: this.hops };
	}

	private wishToGoal({ x, y }: Goal): Wish {
		const [dx, dy] = [x - this.body.x, y - this.body.y];
		const far = Math.hypot(dx, dy) || 1;
		const speed = Math.min(1, far / GOAL.slow) / far;
		return { ...this.wishOfLegs(), x: dx * speed, y: dy * speed, isRunning: far > GOAL.runFrom };
	}

	/** Stops at the goal, or when the way is closed. */
	private watchGoal(last: Body, seconds: number) {
		if (!this.goal) return;
		const { goal, body } = this;
		const hasMoved = Math.hypot(body.x - last.x, body.y - last.y) > seconds * 0.4;
		goal.stuck = hasMoved || body.state === 'air' ? 0 : goal.stuck + seconds;
		if (Math.hypot(goal.x - body.x, goal.y - body.y) < GOAL.near || goal.stuck > GOAL.giveUp) this.dropGoal();
	}

	private eyes(): View {
		const half = this.grid.size / 2;
		const { x, y, z, height } = this.body;
		return { position: new Vector3(x - half, z - GROUND + height - BODY.brow + this.lag, y - half), yaw: this.yaw, pitch: this.pitch };
	}

	// ---------- Doors

	private doorInReach(): number | null {
		const { x, y, z, height } = this.body;
		const flat = Math.cos(this.pitch);
		const hit = hitOf(this.grid, { from: [x, y, z + height - BODY.brow], way: [-Math.sin(this.yaw) * flat, -Math.cos(this.yaw) * flat, Math.sin(this.pitch)] });
		return hit && this.isDoorInReach(hit.index) ? hit.index : null;
	}

	private isDoorInReach(index: number): boolean {
		if (!doorCells(this.grid, index).length) return false;
		const door = spotOf(this.grid.size, index);
		const { x, y, z, height } = this.body;
		return Math.hypot(door.x + 0.5 - x, door.y + 0.5 - y, door.z + 0.5 - (z + height - BODY.brow)) < ARM;
	}

	private openDoor(cells: number[]) {
		for (const cell of cells) this.open.add(cell);
		const door = this.doors.get(cells[0]);
		if (door) door.swing.isOpen = true;
		else this.doors.set(cells[0], { cells, swing: this.scene.takeDoorOut(cells, this.eyes().position), wasNear: false });
	}

	private closeDoor({ cells, swing }: OpenDoor) {
		for (const cell of cells) this.open.delete(cell);
		swing.isOpen = false;
		this.hasLooked = true;
	}

	/** True while a door moves. */
	private stepDoors(seconds: number): boolean {
		let isSwinging = false;
		for (const [key, door] of this.doors) {
			const isAway = door.cells.every((cell) => isAwayFrom(this.grid.size, this.body, cell));
			door.wasNear ||= !isAway;
			if (isAway && door.wasNear && door.swing.isOpen) this.closeDoor(door);
			isSwinging = door.swing.step(seconds) || isSwinging;
			if (!door.swing.isShut) continue;
			this.scene.putDoorBack(door.cells, door.swing);
			this.doors.delete(key);
		}
		return isSwinging;
	}
}
