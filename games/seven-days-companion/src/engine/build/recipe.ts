// A part of a base as a recipe: a ramp, a room, a roof. The recipe is what is saved, and `blocks.ts` makes the blocks from it.
// A ramp and a wall follow a line, and a room, a floor, a roof and a fence fill a plan of any shape.
import { DOOR, FITTINGS, RAMP, SHAPES } from '../../config/blocks.ts';
import type { Part as Cut } from '../edit.ts';
import { LAYERS } from '../grid.ts';
import type { Box } from '../grid.ts';
import type { PathEdge } from '../path.ts';
import { boundsOfRects, Plan } from './area.ts';
import type { Rect } from './area.ts';
import { sizeOf } from './box.ts';
import type { Axis } from './box.ts';
import { boundsOfLane, clampHeights, stepsOf, turnsOf } from './lane.ts';
import type { Bend, Lane } from './lane.ts';
import type { Link } from './route.ts';

export const KINDS = ['block', 'floor', 'wall', 'room', 'ramp', 'roof', 'pillar', 'fence', 'door', 'window', 'ladder', 'pit', 'group', 'hall', 'stand'] as const;
export type Kind = (typeof KINDS)[number];

/** The way a rider keeps to its host: on top of all of it, as a ramp that arrives at it, in one of its sides, or as a thing that stands in it or hangs on it. */
export type Fit = 'top' | 'way' | 'side' | 'in';

/** A part that is whole in a group. It comes back as a part when the group is put down. */
export interface Member {
	id: number;
	recipe: Recipe;
	host: number | null;
	fit: Fit;
	/** For a hallway: the room where it starts. */
	from?: number | null;
}

export interface Recipe {
	kind: Kind;
	box: Box;
	/** The materials, now and later. For a single block also its shape and how it lies. */
	cell: number;
	/** The side that a ramp climbs to, and the side that a door or a window looks at. */
	turn: number;
	style: string;
	/** For blocks: the axis that points out of the face where the drag started. */
	axis: Axis;
	isHollow: boolean;
	/** Makes the same on the other side of the plot. */
	mirror?: { x: boolean; y: boolean };
	/** For a room, a floor, a roof and a fence: the plan. Without it, the plan is the box. */
	areas?: Rect[];
	/** For a ramp and a wall: the line that it follows. */
	points?: Bend[];
	/** How wide a ramp is, and what is next to it. */
	width?: number;
	edge?: PathEdge;
	/** What the player drew, when the last piece found its own way. */
	sketch?: Bend[];
	/** Where a ramp or a hallway arrives, and where a ladder or a fighting spot is fixed. */
	link?: Link;
	/** Where a hallway starts. */
	from?: Link;
	/** Stands on legs that go down to the ground. For a ladder: it brings the wall that it hangs on. */
	hasLegs?: boolean;
	/** For a room: the shape of its windows, and torches on the outside. */
	windows?: string;
	hasTorches?: boolean;
	/** For a fighting spot: the enemy comes along the side that it is fixed to, or to the other sides. */
	foe?: 'beside' | 'around';
	/** For a fighting spot next to a ramp: the way that the ramp goes. Its last cell is open, so they pass the bars before they get in. */
	enter?: number;
	/** For a group: what is in it. A longer box repeats it. */
	cut?: Cut;
	/** For a group: its whole parts, and the part of each cell in `cut`. 0 is none. */
	members?: { parts: Member[]; owners: number[] };
}

/** The styles of a part, the usual one first. */
export const STYLES: Partial<Record<Kind, { value: string; label: string }[]>> = {
	ramp: [{ value: 'ramp', label: 'Steep' }, { value: 'gentle', label: 'Gentle' }, { value: 'stairs', label: 'Stairs' }],
	room: [{ value: 'closed', label: 'Flat top' }, { value: 'open', label: 'Open top' }],
	roof: [{ value: 'hip', label: 'Four slopes' }, { value: 'gable', label: 'Two slopes' }],
	fence: [{ value: 'railing', label: 'Railing' }, { value: 'bars', label: 'Bars' }, { value: 'block', label: 'Low wall' }],
	window: [{ value: 'window', label: 'Window' }, { value: 'slit', label: 'Arrow slit' }, { value: 'bars', label: 'Bars' }],
	stand: [{ value: 'bars', label: 'Bars' }, { value: 'pole', label: 'Poles' }, { value: 'block', label: 'Low wall' }],
};

export const shapeId = (id: string): number => SHAPES.findIndex((shape) => shape.id === id);

/** Shapes that climb when they are dragged. */
export const climbStyleOf = (shape: number): string | null => ({ [RAMP]: 'ramp', [shapeId('stairs')]: 'stairs', [shapeId('gentle-low')]: 'gentle', [shapeId('gentle-high')]: 'gentle' })[shape] ?? null;

/** These take the place of what is there. All others fill free cells only. */
export const replaces = (kind: Kind): boolean => kind === 'door' || kind === 'window' || kind === 'group';
/** A ramp or a hallway: someone walks along its line. */
export const isWay = (kind: Kind): boolean => kind === 'ramp' || kind === 'hall';
export const areasOf = ({ box, areas }: Pick<Recipe, 'box' | 'areas'>): Rect[] => areas ?? [{ x0: box.x0, y0: box.y0, x1: box.x1, y1: box.y1 }];
export const hasPlan = (kind: Kind): boolean => kind === 'room' || kind === 'floor' || kind === 'roof' || kind === 'fence';
export const laneOf = ({ points, box, width = 1, style, turn, link }: Recipe): Lane => ({ points: points ?? [{ x: box.x0, y: box.y0, z: box.z0 }], width, style, turn, endsFlat: link?.isDoor });

/** True for a group that is one copy of what the player picked up. */
export const isOneCopy = ({ box, cut }: Recipe): boolean => {
	const [width, depth, height] = sizeOf(box);
	return cut !== undefined && cut.width === width && cut.depth === depth && cut.height === height;
};

export const isGable = ({ style, areas }: Recipe): boolean => style === 'gable' && (areas?.length ?? 1) === 1;

const roofRise = (recipe: Recipe): number => {
	if (isGable(recipe)) {
		const short = Math.min(...sizeOf(recipe.box).slice(0, 2));
		return (short >> 1) + (short % 2);
	}
	let rise = 0;
	for (let plan = Plan.of(areasOf(recipe)); plan.cells.length; plan = plan.inner()) rise++;
	return Math.max(1, rise);
};

/** Makes the box fit the recipe: a longer ramp is also higher. */
export function fitBox(recipe: Recipe): Recipe {
	const { kind, box } = recipe;
	if (isWay(kind)) {
		const { points } = clampHeights(laneOf(recipe));
		return { ...recipe, points, box: boundsOfLane({ ...laneOf(recipe), points }) };
	}
	if (kind === 'wall') {
		const { x0, x1, y0, y1 } = boundsOfLane(laneOf(recipe));
		return { ...recipe, box: { ...box, x0, x1, y0, y1 } };
	}
	if (recipe.areas) return fitTop({ ...recipe, box: { ...box, ...boundsOfRects(recipe.areas) } });
	return fitTop(recipe);
}

/** Room for the feet and the head. */
export const STAND_HEIGHT = 2;

/** How high a part is that has no height of its own. */
function fitTop(recipe: Recipe): Recipe {
	const { kind, box } = recipe;
	const withTop = (height: number): Recipe => ({ ...recipe, box: { ...box, z1: Math.min(LAYERS - 1, box.z0 + height - 1) } });
	if (kind === 'roof') return withTop(roofRise(recipe));
	if (kind === 'fence' || kind === 'floor') return withTop(1);
	if (kind === 'door') return withTop(FITTINGS[DOOR].tall);
	if (kind === 'stand') return withTop(STAND_HEIGHT);
	return recipe;
}

const NAMES: Record<Kind, string> = { block: 'Blocks', floor: 'Floor', wall: 'Wall', room: 'Room', ramp: 'Ramp', roof: 'Roof', pillar: 'Pillar', fence: 'Fence', door: 'Door', window: 'Window', ladder: 'Ladder', pit: 'Pit', group: 'Group', hall: 'Hallway', stand: 'Fighting spot' };
export const nameOf = (kind: Kind): string => NAMES[kind];

/** What the player needs to know about the size. */
export function sizeText(recipe: Recipe): string {
	const [width, depth, height] = sizeOf(recipe.box);
	switch (recipe.kind) {
		case 'hall':
		case 'ramp': {
			const lane = laneOf(recipe);
			const bends = turnsOf(lane).filter((turn, at, all) => at && turn !== all[at - 1]).length;
			const climb = lane.points.at(-1)!.z - lane.points[0].z;
			return [`${stepsOf(lane).length} long`, climb < 0 ? `down ${-climb}` : (climb || recipe.kind === 'ramp') && `climbs ${climb}`, bends && `${bends} ${bends === 1 ? 'turn' : 'turns'}`].filter(Boolean).join(', ');
		}
		case 'wall':
			return `${stepsOf(laneOf(recipe)).length} long, ${height} high`;
		case 'pillar':
		case 'ladder':
			return width === 1 && depth === 1 ? `${height} high` : `${width} × ${depth}, ${height} high`;
		case 'door':
			return '';
		case 'pit':
			return `${width} × ${depth}, ${height} deep`;
		case 'stand':
			return `${width} × ${depth}`;
		default:
			return height > 1 ? `${width} × ${depth}, ${height} high` : `${width} × ${depth}`;
	}
}
