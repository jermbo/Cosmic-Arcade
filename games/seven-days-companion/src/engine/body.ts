// How the player walks through a base: over ramps and stairs, up ladders, against walls, and down from an edge.
// All places are in blocks, as on the plan: x to the right, y to the front, z up from the lowest layer.
import { BODY, GRAVITY, GRIP, LATE_JUMP, SPEED } from '../config/body.ts';
import { HATCH, LADDER } from '../config/blocks.ts';
import { fittingOf, isFitting, turnOf } from './cell.ts';
import { indexOf, isInside, LAYERS, spotOf } from './grid.ts';
import type { Grid } from './grid.ts';
import { orient } from './orient.ts';
import { spansAt } from './touch.ts';

export interface Body {
	/** The place of the feet. */
	x: number;
	y: number;
	z: number;
	speedX: number;
	speedY: number;
	speedUp: number;
	state: 'ground' | 'air' | 'ladder';
	/** Less than the full height when the knees are bent. */
	height: number;
	/** Seconds since the feet left the floor. After a jump, it is endless. */
	loose: number;
	/** The highest place since the feet left the ground. */
	top: number;
	/** How many blocks the last fall was. It is there for one step only. */
	fell: number;
}

/** Where the player wants to go, on the plan. The length is from 0 to 1. */
export interface Wish {
	x: number;
	y: number;
	isRunning: boolean;
	isJumping: boolean;
	/** Bends the knees. */
	isLow?: boolean;
	/** Jumps by itself up one block, for a thumb that is busy with the stick. */
	hops?: boolean;
}

const SMALL = 1e-4;
/** A step is never longer than this, so nobody goes through a thin plate. */
const LONGEST_STEP = 0.06;
/** Slower than this is standing still. */
const SLOWEST = 0.05;
const HAND_HEIGHT = 1.2;
/** How far in front of the feet a hop looks for its block. */
const HOP_LOOK = 0.12;
/** Less than this toward a ladder or away from it is walking past it. */
const TOWARD = 0.35;
const NONE: ReadonlySet<number> = new Set();

/** What is solid where the body is, at another place. */
const around = (grid: Grid, x: number, y: number, from: number, to: number, open: ReadonlySet<number>) => spansAt(grid, x, y, BODY.radius - SMALL, from, to, open);

/** The height of the feet when a body this high goes to a place. Null when something is in the way. */
function feetAt(grid: Grid, x: number, y: number, z: number, height: number, stepUp: number, open: ReadonlySet<number>): number | null {
	if (x < BODY.radius || y < BODY.radius || x > grid.size - BODY.radius || y > grid.size - BODY.radius) return null;
	const spans = around(grid, x, y, z, z + stepUp + height, open);
	let feet = z;
	for (const { low, high } of spans) if (high > z + SMALL && high <= z + stepUp && low < z + height) feet = Math.max(feet, high);
	const isFree = spans.every(({ low, high }) => high <= feet + SMALL || low >= feet + height - SMALL);
	return isFree ? feet : null;
}

/** The highest floor under the feet, not lower than `lowest`. */
function floorUnder(grid: Grid, { x, y, z }: Body, lowest: number, open: ReadonlySet<number>): number {
	let floor = 0;
	for (const { high } of around(grid, x, y, lowest - 1, z, open)) if (high <= z + SMALL) floor = Math.max(floor, high);
	return floor;
}

/** A hatch right above a ladder is the last part of the climb. */
function climbCell(grid: Grid, index: number): number | null {
	const cell = grid.cells[index];
	if (!isFitting(cell)) return null;
	if (fittingOf(cell) === LADDER) return cell;
	return fittingOf(cell) === HATCH ? climbCell(grid, index - grid.size * grid.size) : null;
}

/** The way to the wall behind a ladder. Null when there is no ladder at the feet or the hands. */
function ladderAt(grid: Grid, { x, y, z }: Body): { x: number; y: number } | null {
	for (const height of [SMALL, HAND_HEIGHT]) {
		const [column, row, layer] = [Math.floor(x), Math.floor(y), Math.floor(z + height)];
		if (!isInside(grid.size, column, row, layer)) continue;
		const cell = climbCell(grid, indexOf(grid.size, column, row, layer));
		if (cell === null) continue;
		const [wallX, wallY] = orient([0, -1, 0], 0, turnOf(cell));
		return { x: wallX, y: wallY };
	}
	return null;
}

/** Puts a person in a cell, with bent knees when it is low there. On a slab, it stands a little higher. Null when there is no room. */
export function placeBody(grid: Grid, index: number): Body | null {
	const { x, y, z } = spotOf(grid.size, index);
	for (const height of [BODY.height, BODY.lowHeight]) {
		const feet = feetAt(grid, x + 0.5, y + 0.5, z, height, 1, NONE);
		if (feet !== null && feet < LAYERS) return { x: x + 0.5, y: y + 0.5, z: feet, speedX: 0, speedY: 0, speedUp: 0, state: 'air', height, loose: Infinity, top: feet, fell: 0 };
	}
	return null;
}

/** Goes as far as it can. Against a wall, it slides along it. False when something was in the way. */
function moveOver(grid: Grid, body: Body, byX: number, byY: number, open: ReadonlySet<number>): boolean {
	const stepUp = body.state === 'air' ? 0.05 : BODY.stepUp;
	for (const [dx, dy] of [[byX, byY], [byX, 0], [0, byY]]) {
		if (!dx && !dy) continue;
		const feet = feetAt(grid, body.x + dx, body.y + dy, body.z, body.height, stepUp, open);
		if (feet === null) continue;
		body.x += dx;
		body.y += dy;
		body.z = feet;
		return dx === byX && dy === byY;
	}
	// In a jump, the push stays, so the body goes over the edge as soon as the feet are high enough.
	if (body.state !== 'air') body.speedX = body.speedY = 0;
	return !byX && !byY;
}

/** True when there is a block in front that a jump can get on. */
function canHop(grid: Grid, { x, y, z, height }: Body, wish: Wish, open: ReadonlySet<number>): boolean {
	const long = Math.hypot(wish.x, wish.y);
	if (!long) return false;
	const feet = feetAt(grid, x + (wish.x / long) * HOP_LOOK, y + (wish.y / long) * HOP_LOOK, z, height, BODY.jumpUp, open);
	return feet !== null && feet > z + BODY.stepUp;
}

/** Bends the knees, or stands up again when there is room. */
function setHeight(grid: Grid, body: Body, isLow: boolean, open: ReadonlySet<number>) {
	if (isLow) body.height = BODY.lowHeight;
	else if (body.height < BODY.height && feetAt(grid, body.x, body.y, body.z, BODY.height, 0, open) !== null) body.height = BODY.height;
}

function jump(body: Body, speedUp: number) {
	body.speedUp = speedUp;
	body.state = 'air';
	body.loose = Infinity;
	body.top = body.z;
}

function rise(grid: Grid, body: Body, by: number, open: ReadonlySet<number>) {
	const head = body.z + body.height;
	let room = Infinity;
	for (const { low } of around(grid, body.x, body.y, head - SMALL * 2, head + by, open)) if (low >= head - SMALL * 2) room = Math.min(room, low - head);
	if (room < by) body.speedUp = 0;
	body.z += Math.max(0, Math.min(by, room));
}

/** Down, until there is a floor. True when the feet are on it. */
function sink(grid: Grid, body: Body, by: number, open: ReadonlySet<number>): boolean {
	const floor = floorUnder(grid, body, body.z - by, open);
	const isDown = body.z - by <= floor + SMALL;
	body.z = isDown ? floor : body.z - by;
	return isDown;
}

function land(body: Body) {
	if (body.state === 'air') body.fell = Math.max(body.fell, body.top - body.z);
	body.state = 'ground';
	body.loose = 0;
	body.speedUp = 0;
	body.top = body.z;
}

/** On a ladder, forward is up and back is down. To the side is off the ladder. */
function climb(grid: Grid, body: Body, wish: Wish, wall: { x: number; y: number }, seconds: number, open: ReadonlySet<number>) {
	const toward = wish.x * wall.x + wish.y * wall.y;
	body.state = 'ladder';
	body.loose = 0;
	body.speedUp = 0;
	body.top = body.z;
	const isGoingDown = toward < -TOWARD;
	const alongX = wish.x - toward * wall.x;
	const alongY = wish.y - toward * wall.y;
	const pull = isGoingDown ? 0 : toward;
	body.speedX = (alongX + pull * wall.x) * SPEED.climb * 0.6;
	body.speedY = (alongY + pull * wall.y) * SPEED.climb * 0.6;
	if (toward > TOWARD) rise(grid, body, SPEED.climb * seconds, open);
	moveOver(grid, body, body.speedX * seconds, body.speedY * seconds, open);
	if (isGoingDown && sink(grid, body, SPEED.climb * seconds, open)) land(body);
}

function walk(grid: Grid, body: Body, wish: Wish, seconds: number, open: ReadonlySet<number>) {
	const speed = body.height < BODY.height ? SPEED.low : wish.isRunning ? SPEED.run : SPEED.walk;
	const grip = 1 - Math.exp(-seconds * (body.state === 'air' ? GRIP.air : GRIP.ground));
	body.speedX += (wish.x * speed - body.speedX) * grip;
	body.speedY += (wish.y * speed - body.speedY) * grip;
	if (body.state !== 'air' && !wish.x && !wish.y && Math.hypot(body.speedX, body.speedY) < SLOWEST) body.speedX = body.speedY = 0;
	const isFree = moveOver(grid, body, body.speedX * seconds, body.speedY * seconds, open);
	if (!isFree && wish.hops && body.state === 'ground' && canHop(grid, body, wish, open)) jump(body, SPEED.jump);
	if (body.state !== 'air') {
		// Down a ramp or a stair, the feet stay on it.
		if (body.z - floorUnder(grid, body, body.z - BODY.stepUp, open) <= BODY.stepUp) {
			sink(grid, body, BODY.stepUp, open);
			return land(body);
		}
		body.state = 'air';
		body.top = body.z;
	}
	body.loose += seconds;
	body.speedUp = Math.max(-SPEED.longestFall, body.speedUp - GRAVITY * seconds);
	if (body.speedUp > 0) rise(grid, body, body.speedUp * seconds, open);
	else if (sink(grid, body, -body.speedUp * seconds, open)) return land(body);
	body.top = Math.max(body.top, body.z);
}

function stepOnce(grid: Grid, body: Body, wish: Wish, seconds: number, open: ReadonlySet<number>) {
	setHeight(grid, body, Boolean(wish.isLow), open);
	const wall = ladderAt(grid, body);
	const toward = wall ? wish.x * wall.x + wish.y * wall.y : 0;
	// On the ground next to a ladder, only a walk to the wall climbs.
	const isClimbing = wall && !(body.state === 'air' && body.speedUp > 0) && (body.state !== 'ground' || toward > TOWARD);
	if (wish.isJumping && (body.state !== 'air' || body.loose < LATE_JUMP)) {
		if (wall && body.state === 'ladder') {
			body.speedX = -wall.x * SPEED.walk;
			body.speedY = -wall.y * SPEED.walk;
		}
		jump(body, body.state === 'ladder' ? SPEED.jump / 2 : SPEED.jump);
	} else if (isClimbing) return climb(grid, body, wish, wall, seconds, open);
	else if (body.state === 'ladder') body.state = 'air';
	walk(grid, body, wish, seconds, open);
}

/** The body a moment later. `open` has the cells of the doors and hatches that stand open. */
export function stepBody(grid: Grid, before: Body, wish: Wish, seconds: number, open: ReadonlySet<number> = NONE): Body {
	const body = { ...before, fell: 0 };
	const fastest = Math.max(SPEED.run, Math.hypot(body.speedX, body.speedY), Math.abs(body.speedUp) / 4);
	const count = Math.max(1, Math.ceil((fastest * seconds) / LONGEST_STEP));
	for (let step = 0; step < count; step++) stepOnce(grid, body, step ? { ...wish, isJumping: false } : wish, seconds / count, open);
	return body;
}
