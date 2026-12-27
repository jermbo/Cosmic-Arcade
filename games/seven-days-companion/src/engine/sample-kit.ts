// What the sample bases share: how a sample is described, and the parts that many of them use.
import { HALF, POLE } from '../config/blocks.ts';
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
