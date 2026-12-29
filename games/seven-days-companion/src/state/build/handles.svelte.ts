// What the player can take on the live part. White handles change what is there, and green ones with a plus add something.
import { facesOf } from '../../engine/build/change.ts';
import { landingsOf, stepsOf, turnsOf } from '../../engine/build/lane.ts';
import { laneOf } from '../../engine/build/recipe.ts';
import type { Handles, Ribbon } from '../../scene/live-marks.ts';
import { aiming } from './aim.svelte.ts';
import { hand } from './hand.svelte.ts';
import { lines } from './lines.svelte.ts';
import { hands } from './live.svelte.ts';

const handles = $derived.by((): Handles | null => {
	const { live, isDrawing } = hands;
	const { isAdding } = lines;
	if (!live || ((hand.tool === 'erase' || hand.tool === 'look') && !isAdding)) return null;
	const { recipe } = live;
	const last = recipe.points?.at(-1);
	const box = recipe.kind === 'wall' && last ? { ...recipe.box, x0: last.x, x1: last.x, y0: last.y, y1: last.y } : recipe.box;
	const isBusy = isDrawing || isAdding;
	const canLift = recipe.kind === 'ramp' && lines.bendAt > 0;
	return {
		frame: last ? null : recipe.box,
		box,
		faces: isBusy ? [] : facesOf(recipe),
		arrowsAdd: recipe.kind === 'group',
		bends: lines.bends.map((bend, at) => ({ ...bend, isChosen: at === lines.bendAt })),
		lift: canLift && !isBusy ? lines.bends[lines.bendAt] : null,
		plus: lines.canAdd && last && !isDrawing ? { from: last, way: turnsOf(laneOf(recipe)).at(-1) ?? recipe.turn } : null,
		isAdding,
	};
});

/** The floor of the ramp that the player holds or draws. It also shows where it is flat on the ground. */
const ribbon = $derived.by((): Ribbon | null => {
	const recipe = [aiming.draft?.recipe, hands.live?.recipe].find((one) => one?.kind === 'ramp');
	if (!recipe) return null;
	const lane = laneOf(recipe);
	return { steps: stepsOf(lane), landings: landingsOf(lane), width: lane.width };
});

export const holding = {
	get handles(): Handles | null {
		return handles;
	},
	get ribbon(): Ribbon | null {
		return ribbon;
	},
};
