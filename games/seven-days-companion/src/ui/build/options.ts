// What the player can choose about a part. The live part answers first, and then the part in the hand.
import type { Rise } from '../../engine/build/lane.ts';
import { STYLES } from '../../engine/build/recipe.ts';
import { actions } from '../../state/build/actions.svelte.ts';
import { hand } from '../../state/build/hand.svelte.ts';
import { lines } from '../../state/build/lines.svelte.ts';
import { hands } from '../../state/build/live.svelte.ts';
import { settings } from '../../state/settings.svelte.ts';

export const SLOPES: { value: Rise; label: string }[] = [
	{ value: 1, label: 'Climb' },
	{ value: 0, label: 'Flat' },
	{ value: -1, label: 'Down' },
];
export const WIDTHS = [1, 2, 3].map((value) => ({ value, label: `${value} wide` }));

export const options = {
	get styles() {
		return actions.subject ? STYLES[actions.subject] : undefined;
	},
	get isRamp(): boolean {
		if (hands.live) return hands.live.recipe.kind === 'ramp';
		return hand.tool === 'build' && hand.line?.kind === 'ramp';
	},
	/** The slope is for the next piece, so it only shows when a next piece can come. */
	get hasSlope(): boolean {
		return this.isRamp && (!hands.live || lines.isAdding);
	},
	get isBlock(): boolean {
		return actions.subject === 'block' && !this.isRamp;
	},
	get materials() {
		return settings.data.materials.map(({ name, color }, value) => ({ value, label: name, color }));
	},
};
