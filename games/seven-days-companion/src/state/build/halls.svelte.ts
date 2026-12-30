// A hallway is two clicks: the room where it starts, and the room where it ends.
import { boxOf } from '../../engine/build/box.ts';
import { hallBetween, isPlace } from '../../engine/build/hall.ts';
import { recipeOf } from '../../engine/build/hand.ts';
import type { Recipe } from '../../engine/build/recipe.ts';
import type { World } from '../../engine/build/world.ts';
import type { Grid } from '../../engine/grid.ts';
import { aiming } from './aim.svelte.ts';
import { hand } from './hand.svelte.ts';
import { hands } from './live.svelte.ts';

const ASK_ROOM = 'Point at a room, a platform or a fighting spot.';
const ASK_END = 'Now the room where it ends.';
export const NO_HALL = 'There is no room for a hallway between these two. Move one of them, or make the hallway smaller.';

let chosen = $state<number | null>(null);
const start = $derived(chosen !== null && hand.tool === 'build' && hand.held.kind === 'hall' && hands.world.built.has(chosen) ? chosen : null);

/** The room that a block belongs to, also when the block is its door or its roof. */
function placeAt(index: number): number | null {
	const { owner, built } = hands.world;
	const part = built.get(owner[index]);
	if (!part) return null;
	if (isPlace(part.recipe.kind)) return owner[index];
	const host = part.host === null ? undefined : built.get(part.host);
	return host && isPlace(host.recipe.kind) ? part.host : null;
}

function cellsOf(ids: (number | null)[]): number[] {
	const cells: number[] = [];
	hands.world.owner.forEach((id, index) => id && ids.includes(id) && cells.push(index));
	return cells;
}

/** The last answer, because a mouse stays on one room for many moves. */
let last: { grid: Grid; key: string; recipe: Recipe | null } | null = null;
function between({ grid, built }: World, from: number, to: number): Recipe | null {
	const like = recipeOf(hand.now, 'hall', boxOf({ x: 0, y: 0, z: 0 }), { points: [{ x: 0, y: 0, z: 0 }], width: hand.rampWidth, edge: hand.hallEdge });
	const key = JSON.stringify([from, to, like]);
	if (last?.grid !== grid || last.key !== key) last = { grid, key, recipe: hallBetween(grid, built.get(from)!.recipe, built.get(to)!.recipe, like) };
	return last.recipe;
}

export const halls = {
	/** The room that the player chose first. */
	get start(): number | null {
		return start;
	},
	startFrom(id: number | null) {
		chosen = id;
		hands.note = id === null ? '' : ASK_END;
		if (id !== null) aiming.mark(cellsOf([id]), 'select');
	},
	click(index: number) {
		const place = placeAt(index);
		if (place === null) return void (hands.note = start === null ? ASK_ROOM : ASK_END);
		if (start === null || start === place) return this.startFrom(start === place ? null : place);
		const recipe = between(hands.world, start, place);
		if (!recipe) return void (hands.note = NO_HALL);
		const from = start;
		chosen = null;
		aiming.clear();
		hands.begin(recipe, { host: place, from, fit: 'way' });
	},
	/** Shows the hallway before the second click. */
	preview(index: number) {
		const place = placeAt(index);
		const recipe = start !== null && place !== null && place !== start ? between(hands.world, start, place) : null;
		aiming.preview(recipe);
		if (!recipe) aiming.mark(cellsOf([start, place]), 'select');
	},
};
