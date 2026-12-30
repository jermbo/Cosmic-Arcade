// Changes a recipe: another size, another place, another direction, another material.
import { FITTINGS } from '../../config/blocks.ts';
import { firstMaterial, fittingOf, isBlock, isFitting, isThing, lastMaterial, turnOf, withMaterials, withTurn } from '../cell.ts';
import { turnPart } from '../edit.ts';
import type { Part as Cut } from '../edit.ts';
import { GROUND, LAYERS } from '../grid.ts';
import type { Box, Spot } from '../grid.ts';
import type { Rect } from './area.ts';
import { sizeOf } from './box.ts';
import type { Axis, Face } from './box.ts';
import { fitBox, isOneCopy } from './recipe.ts';
import type { Recipe } from './recipe.ts';
import type { Link } from './route.ts';

/** The side of the box at each turn. */
const SIDE_OF: Face[] = ['y0', 'x1', 'y1', 'x0'];

/** The sides with an arrow. */
export function facesOf({ kind, turn, cell }: Recipe): Face[] {
	// A bed or a torch is one thing. Only traps come in rows.
	if (kind === 'block' && isFitting(cell) && FITTINGS[fittingOf(cell)].group !== 'trap') return [];
	const flat: Face[] = ['x0', 'x1', 'y0', 'y1'];
	if (kind === 'door' || kind === 'ramp' || kind === 'hall') return [];
	if (kind === 'stand') return flat.filter((face) => face !== SIDE_OF[turn]);
	if (kind === 'wall') return ['z1'];
	if (kind === 'pit') return [...flat, 'z0'];
	if (kind === 'ladder') return ['z0', 'z1'];
	if (kind === 'window') return [...flat.filter((face) => (face[0] === 'x') === (turn % 2 === 0)), 'z0', 'z1'];
	return kind === 'roof' || kind === 'fence' || kind === 'floor' ? flat : kind === 'block' ? [...flat, 'z0', 'z1'] : [...flat, 'z1'];
}

/** Moves one side of a part. The part makes itself again in the new box. */
export function pullPart(size: number, recipe: Recipe, face: Face, by: number): Recipe {
	const { box, kind, cut } = recipe;
	const low = face[1] === '0';
	const isUp = face[0] === 'z';
	let moved = by;
	if (kind === 'group' && cut) {
		// Only whole copies.
		const one = { x: cut.width, y: cut.depth, z: cut.height }[face[0] as 'x' | 'y' | 'z'];
		const copies = Math.max(1, Math.round(sizeOf(box)['xyz'.indexOf(face[0])] / one + (low ? -by : by) / one));
		moved = copies * one - sizeOf(box)['xyz'.indexOf(face[0])];
		if (low) moved = -moved;
	}
	const other = `${face[0]}${low ? '1' : '0'}` as Face;
	const bottom = isUp && box.z0 >= GROUND ? GROUND : 0;
	const end = low ? Math.max(bottom, Math.min(box[other], box[face] + moved)) : Math.min(isUp ? LAYERS - 1 : size - 1, Math.max(box[other], box[face] + moved));
	const shift = end - box[face];
	// On a plan of more than one piece, all pieces at this side grow.
	const areas = isUp ? recipe.areas : recipe.areas?.map((area) => (area[face as keyof Rect] === box[face] ? { ...area, [face]: end } : area));
	if (areas?.some(({ x0, x1, y0, y1 }) => x0 > x1 || y0 > y1)) return recipe;
	return stayInside(size, fitBox({ ...recipe, areas, box: { ...box, [face]: box[face] + shift } }), recipe);
}

export const isOnPlot = (size: number, { x0, y0, z0, x1, y1, z1 }: Box): boolean => x0 >= 0 && y0 >= 0 && z0 >= 0 && x1 < size && y1 < size && z1 < LAYERS;
const stayInside = (size: number, next: Recipe, before: Recipe): Recipe => (isOnPlot(size, next.box) ? next : before);

/** Moves a part by exactly this much, also off the plot. */
export function shiftPart(recipe: Recipe, x: number, y: number, z: number): Recipe {
	if (!x && !y && !z) return recipe;
	const { x0, y0, z0, x1, y1, z1 } = recipe.box;
	const shift = <Kind extends Spot>(point: Kind): Kind => ({ ...point, x: point.x + x, y: point.y + y, z: point.z + z });
	return {
		...recipe,
		box: { x0: x0 + x, y0: y0 + y, z0: z0 + z, x1: x1 + x, y1: y1 + y, z1: z1 + z },
		areas: recipe.areas?.map((area) => ({ x0: area.x0 + x, y0: area.y0 + y, x1: area.x1 + x, y1: area.y1 + y })),
		points: recipe.points?.map(shift),
		sketch: recipe.sketch?.map(shift),
		link: recipe.link && shift(recipe.link),
		from: recipe.from && shift(recipe.from),
		members: recipe.members && { ...recipe.members, parts: recipe.members.parts.map((part) => ({ ...part, recipe: shiftPart(part.recipe, x, y, z) })) },
	};
}

/** Moves a part and keeps it on the plot. A pit stays at the ground. */
export function movePart(size: number, recipe: Recipe, dx: number, dy: number, dz: number): Recipe {
	const { x0, y0, z0, x1, y1, z1 } = recipe.box;
	const keep = (by: number, low: number, high: number, end: number, start = 0) => Math.max(start - low, Math.min(end - high, by));
	const up = recipe.kind === 'pit' ? 0 : keep(dz, z0, z1, LAYERS - 1, z0 >= GROUND ? GROUND : 0);
	return shiftPart(recipe, keep(dx, x0, x1, size - 1), keep(dy, y0, y1, size - 1), up);
}

/** A quarter turn to the right around a point. The part can end off the plot. */
export function turnedPart(recipe: Recipe, center: { x: number; y: number }): Recipe {
	const { x0, y0, x1, y1, z0, z1 } = recipe.box;
	// [x, y] goes to [-y, x], as everywhere in the engine.
	const left = Math.floor(center.x - (y1 - center.y));
	const back = Math.floor(center.y + (x0 - center.x));
	const box = { x0: left, y0: back, z0, x1: left + (y1 - y0), y1: back + (x1 - x0), z1 };
	const cut = recipe.cut && tiled(recipe);
	const place = <Kind extends { x: number; y: number }>(point: Kind): Kind => ({ ...point, x: left + (y1 - point.y), y: back + (point.x - x0) });
	const turnLink = (link: Link): Link => ({ ...place(link), turn: (link.turn + 1) % 4 });
	const members = recipe.members && isOneCopy(recipe) ? recipe.members : undefined;
	return {
		...recipe,
		box,
		turn: (recipe.turn + 1) % 4,
		cell: isThing(recipe.cell) ? withTurn(recipe.cell, turnOf(recipe.cell) + 1) : recipe.cell,
		axis: recipe.axis === 2 ? 2 : ((1 - recipe.axis) as Axis),
		cut: cut && turnPart(cut),
		areas: recipe.areas?.map((area) => ({ x0: left + (y1 - area.y1), x1: left + (y1 - area.y0), y0: back + (area.x0 - x0), y1: back + (area.x1 - x0) })),
		points: recipe.points?.map(place),
		sketch: recipe.sketch?.map(place),
		link: recipe.link && turnLink(recipe.link),
		from: recipe.from && turnLink(recipe.from),
		enter: recipe.enter === undefined ? undefined : (recipe.enter + 1) % 4,
		mirror: recipe.mirror && { x: recipe.mirror.y, y: recipe.mirror.x },
		members: members && {
			parts: members.parts.map((part) => ({ ...part, recipe: turnedPart(part.recipe, center) })),
			owners: turnPart({ ...recipe.cut!, cells: members.owners }, (owner) => owner).cells,
		},
	};
}

/** How far a box must move to be on the plot again. */
export function wayBack(size: number, { x0, y0, x1, y1 }: Box): { x: number; y: number } {
	const back = (low: number, high: number) => Math.max(-low, Math.min(0, size - 1 - high));
	return { x: back(x0, x1), y: back(y0, y1) };
}

/** A repeated group as one piece, so it turns as a whole. */
function tiled({ box, cut }: Recipe): Cut {
	const [width, depth, height] = sizeOf(box);
	const cells = Array.from({ length: width * depth * height }, (_, at) => {
		const [x, y, z] = [at % width, Math.floor(at / width) % depth, Math.floor(at / (width * depth))];
		return cut!.cells[((z % cut!.height) * cut!.depth + (y % cut!.depth)) * cut!.width + (x % cut!.width)];
	});
	return { name: '', width, depth, height, cells };
}

/** Changes each block of a recipe, also the ones in a group. */
function withEachCell(recipe: Recipe, change: (cell: number) => number): Recipe {
	const changeBlock = (cell: number) => (isBlock(cell) ? change(cell) : cell);
	return {
		...recipe,
		cell: changeBlock(recipe.cell),
		cut: recipe.cut && { ...recipe.cut, cells: recipe.cut.cells.map(changeBlock) },
		members: recipe.members && { ...recipe.members, parts: recipe.members.parts.map((part) => ({ ...part, recipe: withEachCell(part.recipe, change) })) },
	};
}

export const withMaterial = (recipe: Recipe, first: number, last: number): Recipe => withEachCell(recipe, (cell) => withMaterials(cell, first, last));
/** The part when its upgrades are done. */
export const finishedPart = (recipe: Recipe): Recipe => withEachCell(recipe, (cell) => (firstMaterial(cell) === lastMaterial(cell) ? cell : withMaterials(cell, lastMaterial(cell), lastMaterial(cell))));
/** What a part is made of now. Null for a fitting and for earth. */
export const materialOfPart = ({ cell }: Recipe): number | null => (isBlock(cell) ? firstMaterial(cell) : null);
