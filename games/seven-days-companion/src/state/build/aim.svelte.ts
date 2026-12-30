// What the pointer is on, and what is marked there: a draft of the next part, or the blocks that a click takes.
import { cellOnLayer, hitOf } from '../../engine/aim.ts';
import type { Ray } from '../../engine/aim.ts';
import { TOP } from '../../engine/build/hand.ts';
import type { Target } from '../../engine/build/hand.ts';
import type { Recipe } from '../../engine/build/recipe.ts';
import { givesWay } from '../../engine/build/legs.ts';
import { NO_CELLS, overlayOf } from '../../engine/build/world.ts';
import { isThing } from '../../engine/cell.ts';
import { LAYERS, spotOf } from '../../engine/grid.ts';
import type { Grid } from '../../engine/grid.ts';
import type { Aim } from '../../scene/base-scene.ts';
import { workspace } from '../workspace.svelte.ts';
import { hand } from './hand.svelte.ts';
import { hands } from './live.svelte.ts';

/** A line from the eye. The plan looks straight down, and works on its open level only. */
export interface BuildRay extends Ray {
	level?: number;
}

/** What a drag or the mouse makes now. It is not in the base yet. */
let draft = $state.raw<{ recipe: Recipe; supports: ReadonlyMap<number, number> } | null>(null);
let marked = $state.raw<Aim | null>(null);

const picture = $derived.by((): Aim | null => {
	if (marked) return marked;
	if (!draft) return null;
	return { cells: overlayOf({ grid: hands.grid }, { id: 0, recipe: draft.recipe, riders: [], supports: draft.supports }).cells, look: 'build' };
});

/** The block or the earth under the pointer. With an open level, the hand works on that level: next to its blocks, on them, or in the free air. */
export function hitUnder(ray: BuildRay, grid: Grid = hands.grid): Target | null {
	const { size } = grid;
	const level = ray.level ?? (workspace.isCut ? workspace.layer : null);
	const hit = hitOf(grid, ray, level ?? LAYERS - 1);
	if (level === null) return hit;
	if (hit && spotOf(size, hit.index).z === level) return { ...hit, next: hit.next !== null && spotOf(size, hit.next).z === level ? hit.next : null };
	const index = cellOnLayer(size, ray, level);
	return index === null ? null : { index, next: index, side: TOP };
}

/** What a click works on. A new part does not stand on spikes, it takes their place. */
export function targetOf(ray: BuildRay): Target | null {
	const target = hitUnder(ray);
	const isOverSmall = hand.tool === 'build' && hand.held.kind !== 'block' && target && givesWay(hands.grid.cells[target.index]);
	return isOverSmall ? { index: target.index, next: target.index, side: TOP } : target;
}

/** The block that a click selects. In a pit, a click on the earth selects the pit. */
export function selectable({ index, next }: Target): number | null {
	if (isThing(hands.grid.cells[index])) return index;
	const isPit = (cell: number | null): cell is number => cell !== null && (hands.owns(cell) || hands.world.owner[cell] > 0) && !isThing(hands.grid.cells[cell]);
	return isPit(next) ? next : isPit(index) ? index : null;
}

export const aiming = {
	get draft() {
		return draft;
	},
	/** The pillars of the draft stay until the new ones come, so they do not flicker. */
	setDraft: (recipe: Recipe | null) => (draft = recipe && { recipe, supports: draft?.supports ?? NO_CELLS }),
	holdDraft: (supports: ReadonlyMap<number, number>) => (draft = draft && { ...draft, supports }),
	/** The same recipe again changes nothing, so a mouse that moves over one block costs nothing. */
	preview(recipe: Recipe | null) {
		if (!recipe || !draft || JSON.stringify(draft.recipe) !== JSON.stringify(recipe)) draft = recipe && { recipe, supports: NO_CELLS };
	},
	get marked(): Aim | null {
		return marked;
	},
	mark: (cells: Iterable<number>, look: Aim['look']) => (marked = { cells: new Map([...cells].map((index) => [index, 0])), look }),
	unmark: () => (marked = null),
	clear() {
		draft = null;
		marked = null;
	},
	get picture(): Aim | null {
		return picture;
	},
};
