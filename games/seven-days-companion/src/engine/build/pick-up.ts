// Picks something up from the base: a part that keeps its recipe, or any set of blocks as a group.
import { block, EMPTY, firstMaterial, isBlock, isThing } from '../cell.ts';
import { indexOf, spotOf } from '../grid.ts';
import type { Box } from '../grid.ts';
import { boxOf, sizeOf } from './box.ts';
import type { Member, Recipe } from './recipe.ts';
import { NO_CELLS, overlayOf, without, withoutCells } from './world.ts';
import type { Live, Rider, State, World } from './world.ts';

/** Takes a part out of the world and makes it live, with all that goes along with it. */
export function reopen(source: World, id: number): State {
	const found = source.built.get(id);
	if (!found) return { world: source, live: null };
	const riders = [...source.built].flatMap(([other, part]): Rider[] => (part.host === id ? [{ id: other, recipe: part.recipe, fit: part.fit }] : []));
	const ids = new Set([id, ...riders.map((rider) => rider.id)]);
	const world = { ...without(source, (_, owner) => ids.has(owner)), built: new Map([...source.built].filter(([other]) => !ids.has(other))) };
	const live: Live = { id, recipe: found.recipe, riders, host: found.host, fit: found.fit, supports: NO_CELLS, source };
	// What the recipe does not make are the pillars from before.
	const made = overlayOf(world, live).cells;
	const supports = new Map<number, number>();
	source.owner.forEach((owner, index) => {
		if (ids.has(owner) && !made.has(index) && isThing(source.grid.cells[index])) supports.set(index, source.grid.cells[index]);
	});
	return { world, live: { ...live, supports } };
}

/** Pillars under a group are of the material that it has most of. */
function mainMaterialOf(cells: number[]): number {
	const amounts = new Map<number, number>();
	for (const cell of cells) if (isBlock(cell)) amounts.set(firstMaterial(cell), (amounts.get(firstMaterial(cell)) ?? 0) + 1);
	return [...amounts].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 0;
}

/** Any set of blocks. One whole part comes as that part. More than one comes as a group that remembers its parts. */
export function pickUp(source: World, indexes: Iterable<number>, id: number): State {
	const { grid, owner } = source;
	const taken = new Set([...indexes].filter((index) => isThing(grid.cells[index])));
	if (!taken.size) return { world: source, live: null };
	const whole = wholePartsIn(source, taken);
	const [first] = whole.keys();
	if (whole.size && [...taken].every((index) => owner[index] === first || source.built.get(owner[index])?.host === first)) return reopen(source, first);

	const spots = [...taken].map((index) => spotOf(grid.size, index));
	const box = spots.reduce<Box>((all, { x, y, z }) => ({ x0: Math.min(all.x0, x), y0: Math.min(all.y0, y), z0: Math.min(all.z0, z), x1: Math.max(all.x1, x), y1: Math.max(all.y1, y), z1: Math.max(all.z1, z) }), boxOf(spots[0]));
	const [width, depth, height] = sizeOf(box);
	const cells = new Array<number>(width * depth * height).fill(EMPTY);
	const owners = new Array<number>(cells.length).fill(0);
	for (const { x, y, z } of spots) {
		const [at, index] = [((z - box.z0) * depth + y - box.y0) * width + x - box.x0, indexOf(grid.size, x, y, z)];
		cells[at] = grid.cells[index];
		if (whole.has(owner[index])) owners[at] = owner[index];
	}
	const members = whole.size ? { parts: [...whole.values()], owners } : undefined;
	const recipe: Recipe = { kind: 'group', box, cell: block(mainMaterialOf(cells)), turn: 0, style: '', axis: 2, isHollow: false, cut: { name: '', width, depth, height, cells }, members };
	return { world: withoutCells(source, taken), live: { id, recipe, riders: [], host: null, fit: 'top', supports: NO_CELLS, source } };
}

/** The parts with all their blocks in the set. A part with a mirror stays out, because its other side does not move along. */
function wholePartsIn({ grid, owner, built }: World, taken: ReadonlySet<number>): Map<number, Member> {
	const ids = new Set([...taken].map((index) => owner[index]).filter((id) => built.has(id) && !built.get(id)!.recipe.mirror));
	owner.forEach((id, index) => {
		if (id && ids.has(id) && !taken.has(index) && isThing(grid.cells[index])) ids.delete(id);
	});
	return new Map([...ids].map((id) => {
		const { recipe, host, fit } = built.get(id)!;
		return [id, { id, recipe, fit, host: host !== null && ids.has(host) ? host : null }];
	}));
}

/** The same thing with new ids, for a copy. Its ramps let go of the building. */
export function copied(live: Live, freshId: () => number): Live {
	const { members } = live.recipe;
	const fresh = new Map<number, number>();
	const idFor = (id: number) => fresh.get(id) ?? fresh.set(id, freshId()).get(id)!;
	const recipe = { ...live.recipe, link: undefined, sketch: undefined, members: members && {
		parts: members.parts.map((part) => ({ ...part, id: idFor(part.id), host: part.host && idFor(part.host) })),
		owners: members.owners.map((id) => id && idFor(id)),
	} };
	return { ...live, id: freshId(), recipe, host: null, riders: live.riders.map((rider) => ({ ...rider, id: freshId(), recipe: { ...rider.recipe, sketch: undefined } })), supports: NO_CELLS, source: null };
}
