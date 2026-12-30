// A small picture of a whole part, from the same blocks that the part really makes.
import { FITTINGS } from '../../config/blocks.ts';
import type { Material } from '../../config/blocks.ts';
import { block, fittingOf, isBlock, isThing, lastMaterial } from '../../engine/cell.ts';
import { GROUND, spotOf } from '../../engine/grid.ts';
import type { Box, Spot } from '../../engine/grid.ts';
import { drawShape, EARTH_COLOR } from '../../map/shape-picture.ts';
import type { Bend } from '../../engine/build/lane.ts';
import { blocksOf } from '../../engine/build/blocks.ts';
import { fitBox } from '../../engine/build/recipe.ts';
import type { Kind, Recipe } from '../../engine/build/recipe.ts';
import type { Part } from '../../engine/edit.ts';

const PLOT = 9;
const box = (x0: number, y0: number, x1: number, y1: number, low = 0, high = 0): Box => ({ x0, y0, z0: GROUND + low, x1, y1, z1: GROUND + high });
const line = (...points: [number, number, number][]): Bend[] => points.map(([x, y, z]) => ({ x, y, z: GROUND + z }));
const WALL: Pick<Recipe, 'kind' | 'box' | 'points'> = { kind: 'wall', box: box(2, 4, 4, 4, 0, 2), points: line([2, 4, 0], [4, 4, 0]) };

type Scene = Pick<Recipe, 'kind' | 'box'> & Partial<Recipe>;
/** The size of each part in its picture. A door and a window need a wall around them. */
const SCENES: Partial<Record<Kind, Scene[]>> = {
	floor: [{ kind: 'floor', box: box(2, 2, 5, 5) }],
	wall: [{ kind: 'wall', box: box(1, 2, 5, 5, 0, 1), points: line([5, 2, 0], [1, 2, 0], [1, 5, 0]) }],
	room: [{ kind: 'room', box: box(2, 2, 5, 5, 0, 3) }],
	ramp: [{ kind: 'ramp', box: box(1, 1, 5, 5), points: line([1, 5, 0], [4, 5, 3], [5, 5, 3], [5, 2, 5]) }],
	roof: [{ kind: 'roof', box: box(1, 1, 5, 5) }],
	pillar: [{ kind: 'pillar', box: box(1, 1, 5, 5, 0, 3) }],
	fence: [{ kind: 'fence', box: box(1, 1, 4, 4) }],
	door: [WALL, { kind: 'door', box: box(3, 4, 3, 4) }],
	window: [WALL, { kind: 'window', box: box(3, 4, 3, 4, 1, 1) }],
	hall: [{ kind: 'hall', box: box(1, 4, 6, 4), points: line([1, 4, 0], [6, 4, 0]), edge: 'walls', from: { x: 1, y: 4, z: GROUND, turn: 3, isDoor: true }, link: { x: 6, y: 4, z: GROUND, turn: 1, isDoor: true } }],
	stand: [{ kind: 'stand', box: box(2, 2, 4, 4, 1, 2), foe: 'around' }],
	ladder: [WALL, { kind: 'ladder', box: box(3, 5, 3, 5, 0, 2) }],
};
const TURNS: Partial<Record<Kind, number>> = { door: 2, window: 2 };

/** The same directions as in `shape-picture.ts`. */
const flat = ({ x, y, z }: { x: number; y: number; z: number }) => ({ across: 0.8 * x - 0.6 * y, up: 0.89 * z - 0.27 * x - 0.36 * y, near: 0.53 * x + 0.72 * y + 0.45 * z });
const SHAPE_ROOM = 0.62;

interface Block extends Spot {
	cell: number;
	color: string;
}

const colorOf = (cell: number, materials: Material[]): string => (isBlock(cell) ? materials[lastMaterial(cell)].color : FITTINGS[fittingOf(cell)].color);

/** The blocks of a whole part, as it looks when the player builds it. */
export function blocksOfKind(kind: Kind, style: string, material: number, materials: Material[]): Block[] {
	if (kind === 'pit') return rim();
	const cells = new Map<number, number>();
	for (const scene of SCENES[kind] ?? []) {
		const recipe = fitBox({ cell: block(material), turn: TURNS[scene.kind] ?? 0, style, axis: 2, isHollow: false, ...scene });
		for (const [index, cell] of blocksOf(PLOT, recipe)) cells.set(index, cell);
	}
	return [...cells].map(([index, cell]) => ({ cell, color: colorOf(cell, materials), ...spotOf(PLOT, index) }));
}

/** A pit is a hole, so its picture is the earth around it. */
function rim(): Block[] {
	const width = 5;
	const cells = Array.from({ length: width * width }, (_, at) => ({ x: at % width, y: Math.floor(at / width), z: 0 }));
	return cells.filter(({ x, y }) => x === 0 || y === 0 || x === width - 1 || y === width - 1).map((spot) => ({ ...spot, cell: block(0), color: EARTH_COLOR }));
}

export function blocksOfSaved({ width, depth, cells }: Part, materials: Material[]): Block[] {
	return cells.flatMap((cell, at) => (isThing(cell) ? [{ cell, color: colorOf(cell, materials), x: at % width, y: Math.floor(at / width) % depth, z: Math.floor(at / (width * depth)) }] : []));
}

export function drawBlocks(context: CanvasRenderingContext2D, size: number, blocks: Block[]) {
	if (!blocks.length) return;
	const placed = blocks.map((one) => ({ ...one, ...flat(one) })).sort((a, b) => a.near - b.near);
	const [left, right] = [Math.min(...placed.map((one) => one.across)), Math.max(...placed.map((one) => one.across))];
	const [low, high] = [Math.min(...placed.map((one) => one.up)), Math.max(...placed.map((one) => one.up))];
	const unit = size / (Math.max(right - left, high - low) + 1.6);
	const cellSize = unit / SHAPE_ROOM;
	for (const { cell, color, across, up } of placed) {
		context.save();
		context.translate(size / 2 + (across - (left + right) / 2) * unit - cellSize / 2, size / 2 - (up - (low + high) / 2) * unit - cellSize / 2);
		drawShape(context, cell, cellSize, color);
		context.restore();
	}
}
