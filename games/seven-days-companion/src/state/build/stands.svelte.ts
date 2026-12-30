// A place to fight from is one click on a ramp or on a building. The first one is also where the player stands on horde night.
import type { Target } from '../../engine/build/hand.ts';
import { middleOf, standAt } from '../../engine/build/stand.ts';
import type { Recipe } from '../../engine/build/recipe.ts';
import { indexOf } from '../../engine/grid.ts';
import { store } from '../designs.svelte.ts';
import { zombies } from '../zombies.svelte.ts';
import { aiming } from './aim.svelte.ts';
import { hand } from './hand.svelte.ts';
import { hands } from './live.svelte.ts';

const ASK_PLACE = 'Point at a ramp, or at the side of a building.';

const placeIn = ({ box }: Recipe): number => {
	const { x, y, z } = middleOf(box);
	return indexOf(store.grid.size, x, y, z);
};

export const stands = {
	click(target: Target) {
		const made = standAt(hands.world, hand.now, target);
		if (!made) return void (hands.note = ASK_PLACE);
		aiming.clear();
		hands.begin(made.recipe, { host: made.host, fit: 'way' });
		this.useFirst(made.recipe);
	},
	preview: (target: Target) => aiming.preview(standAt(hands.world, hand.now, target)?.recipe ?? null),
	/** A base with no place yet gets this one. */
	useFirst(recipe: Recipe) {
		if (store.stand === null) this.use(recipe);
	},
	use: (recipe: Recipe) => zombies.fightFrom(placeIn(recipe)),
	isUsed: (recipe: Recipe): boolean => store.stand === placeIn(recipe),
	/** All fighting spots in the base. */
	get all(): Recipe[] {
		return [...hands.world.built.values()].flatMap(({ recipe }) => (recipe.kind === 'stand' ? [recipe] : []));
	},
};
