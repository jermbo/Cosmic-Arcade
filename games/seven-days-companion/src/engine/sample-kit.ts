// What the sample bases share: how a sample is described, and the parts that many of them use.
import { HALF, POLE, RAMP, SHAPES } from '../config/blocks.ts';
import type { Grid } from './grid.ts';
import type { Side } from './routes.ts';
import type { CombatSpot } from './save.ts';
import type { Point, Site } from './site.ts';

/** `Journey` is a base with five hordes. */
export type SampleGroup = 'Journey' | 'Early' | 'Mid' | 'Late';

export interface DayPlan {
	day: number;
	/** What this day adds, for the player. */
	note: string;
	build: (site: Site) => void;
	spots: { name: string; at: Point }[];
}

export interface Sample {
	id: string;
	name: string;
	group: SampleGroup;
	/** What the player can learn from it. */
	about: string;
	/** An idea for a fork of it. */
	riff: string;
	/** The plot that it is made on. It gets more room at the end, see `roomierSize`. */
	size: number;
	/** The sides that the horde comes from. The front when it is not given. */
	sides?: Side[];
	days: DayPlan[];
}

export interface SampleDay {
	day: number;
	note: string;
	grid: Grid;
	spots: CombatSpot[];
	sides: Side[];
}

export const WOOD = 0;
export const COBBLESTONE = 1;
export const CONCRETE = 2;
export const STEEL = 3;

/** A wall with a row of bars to shoot through. `y` is the row of the wall. */
export function barWindow(site: Site, x0: number, x1: number, y: number, z: number) {
	site.fill([x0, y, z], [x1, y, z], site.block(POLE));
}

/** A platform on pillars at the corners and in the middle. The top of its floor is at `top`. */
export function platform(site: Site, half: number, top: number) {
	site.fill([-half, -half, top - 1], [half, half, top - 1]);
	for (const x of [-half, 0, half]) for (const y of [-half, 0, half]) if (Boolean(x) === Boolean(y)) site.fill([x, y, 0], [x, y, top - 2]);
}

export function lowWall(site: Site, half: number, z: number) {
	site.walls([-half, -half, z], [half, half, z], site.block(HALF));
}

export const LEGS = (half: number): Point[] => [[-half, -half, 0], [half, -half, 0], [-half, half, 0], [half, half, 0], [0, 0, 0]];

const shapeOfId = (id: string): number => SHAPES.findIndex((shape) => shape.id === id);
export const RAMP_CORNER = shapeOfId('ramp-corner');
export const PYRAMID = shapeOfId('pyramid');
export const SLAB = shapeOfId('slab');
export const ROUND = shapeOfId('round');
export const BARS = shapeOfId('bars');
export const RAILING = shapeOfId('railing');
export const SLIT = shapeOfId('slit');
export const WINDOW = shapeOfId('window');

/** Turns of a block. A ramp goes up to this side, and a railing stands against it. */
export const [BACK, RIGHT, FRONT, LEFT] = [0, 1, 2, 3];
/** The tilt of a block that hangs from the one above it. */
export const UPSIDE_DOWN = 2;
/** The tilt that makes a ramp stand up like the corner of a wall. */
export const ON_LEFT_SIDE = 4;

export type Place = readonly [x: number, y: number];
const MIDDLE: Place = [0, 0];

/** Makes a small circle look round in blocks. */
const ROUNDER = 0.8;
const isInDisc = (radius: number, x: number, y: number) => x * x + y * y <= radius * radius + radius * ROUNDER;

export function disc(radius: number, [cx, cy]: Place = MIDDLE): Place[] {
	const places: Place[] = [];
	for (let y = -radius; y <= radius; y++) for (let x = -radius; x <= radius; x++) if (isInDisc(radius, x, y)) places.push([x + cx, y + cy]);
	return places;
}

/** The outer edge of a disc. No zombie gets through it. */
export function rim(radius: number, center: Place = MIDDLE): Place[] {
	const [cx, cy] = center;
	return disc(radius, center).filter(([x, y]) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => !isInDisc(radius, x - cx + dx, y - cy + dy)));
}

/** The turn that looks away from the middle. */
export function outward([x, y]: Place, [cx, cy]: Place = MIDDLE): number {
	const [dx, dy] = [x - cx, y - cy];
	if (Math.abs(dx) > Math.abs(dy)) return dx > 0 ? RIGHT : LEFT;
	return dy > 0 ? FRONT : BACK;
}

/** The same places on each level from `bottom` to `top`. */
export function stack(site: Site, places: Place[], bottom: number, top = bottom, cellAt: (place: Place) => number = () => site.block()) {
	for (let z = bottom; z <= top; z++) for (const place of places) site.put([...place, z], cellAt(place));
}

/** A round railing at the edge of a disc. */
export function roundRailing(site: Site, radius: number, z: number, center: Place = MIDDLE) {
	stack(site, rim(radius, center), z, z, (place) => site.block(RAILING, outward(place, center)));
}

export interface Area {
	x0: number;
	y0: number;
	x1: number;
	y1: number;
}

export const square = (half: number, [cx, cy]: Place = MIDDLE): Area => ({ x0: cx - half, y0: cy - half, x1: cx + half, y1: cy + half });
export const grow = ({ x0, y0, x1, y1 }: Area, by: number): Area => ({ x0: x0 - by, y0: y0 - by, x1: x1 + by, y1: y1 + by });

export const cornersOf = ({ x0, y0, x1, y1 }: Area): Place[] => [[x0, y0], [x1, y0], [x0, y1], [x1, y1]];

/** A railing along the edge of a deck, with a post on each corner. */
export function railing(site: Site, area: Area, z: number) {
	const { x0, y0, x1, y1 } = area;
	site.fill([x0, y0, z], [x1, y0, z], site.block(RAILING, BACK));
	site.fill([x0, y1, z], [x1, y1, z], site.block(RAILING, FRONT));
	site.fill([x0, y0, z], [x0, y1, z], site.block(RAILING, LEFT));
	site.fill([x1, y0, z], [x1, y1, z], site.block(RAILING, RIGHT));
	stack(site, cornersOf(area), z, z, () => site.block(POLE));
}

/** One ring of ramps that go up to the middle. */
export function slope(site: Site, { x0, y0, x1, y1 }: Area, z: number) {
	site.fill([x0, y0, z], [x1, y0, z], site.block(RAMP, FRONT));
	site.fill([x0, y1, z], [x1, y1, z], site.block(RAMP, BACK));
	site.fill([x0, y0, z], [x0, y1, z], site.block(RAMP, RIGHT));
	site.fill([x1, y0, z], [x1, y1, z], site.block(RAMP, LEFT));
	// Turn 0 has its high point at the back left, and each turn moves it on by one corner.
	site.put([x1, y1, z], site.block(RAMP_CORNER, 0));
	site.put([x0, y1, z], site.block(RAMP_CORNER, 1));
	site.put([x0, y0, z], site.block(RAMP_CORNER, 2));
	site.put([x1, y0, z], site.block(RAMP_CORNER, 3));
}

/** A roof that slopes on all four sides. Each ring of ramps stands on the blocks of the ring before it. */
export function hipRoof(site: Site, area: Area, bottom: number) {
	let z = bottom;
	let ring = area;
	for (; ring.x1 - ring.x0 >= 2 && ring.y1 - ring.y0 >= 2; z++) {
		slope(site, ring, z);
		ring = grow(ring, -1);
		site.walls([ring.x0, ring.y0, z], [ring.x1, ring.y1, z]);
	}
	const isPoint = ring.x0 === ring.x1 && ring.y0 === ring.y1;
	site.fill([ring.x0, ring.y0, z], [ring.x1, ring.y1, z], site.block(isPoint ? PYRAMID : SLAB));
}

/** A roof with two sides and a ridge from the back to the front. The walls below it end at `walls`, and there the roof is closed. */
export function gableRoof(site: Site, { x0, y0, x1, y1 }: Area, bottom: number, walls: number[]) {
	let [z, left, right] = [bottom, x0, x1];
	for (; left < right; z++) {
		site.fill([left, y0, z], [left, y1, z], site.block(RAMP, RIGHT));
		site.fill([right, y0, z], [right, y1, z], site.block(RAMP, LEFT));
		left++;
		right--;
		for (const x of [left, right]) site.fill([x, y0, z], [x, y1, z]);
		for (const y of walls) site.fill([left, y, z], [right, y, z]);
	}
	site.fill([left, y0, z], [left, y1, z], site.block(SLAB));
}

/** A path that climbs slowly: one ramp, a few flat steps, and again. */
export function slowClimb([x0, y0, z0]: Point, [x1, y1, z1]: Point): Point[] {
	const climb = Math.abs(z1 - z0);
	const part = (from: number, to: number, step: number) => Math.round(from + ((to - from) * step) / climb);
	return Array.from({ length: climb }, (_, at) => [part(x0, x1, at + 1), part(y0, y1, at + 1), part(z0, z1, at + 1)] as const);
}
