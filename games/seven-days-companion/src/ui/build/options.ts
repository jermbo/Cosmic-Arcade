// What the player can choose about a part. The live part answers first, and then the part in the hand.
import type { Rise } from '../../engine/build/lane.ts';
import { isFitting } from '../../engine/cell.ts';
import { STYLES } from '../../engine/build/recipe.ts';
import type { Kind } from '../../engine/build/recipe.ts';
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

const HAS_LEGS = new Set<Kind>(['room', 'floor']);
export const STILTS = [{ value: 0, label: 'On the ground' }, ...[3, 5, 8].map((value) => ({ value, label: `Stilts, ${value} high` }))];
export const WINDOWS = [{ value: '', label: 'No windows' }, ...STYLES.window!.map(({ value, label }) => ({ value, label: `${label}s`.replace('ss', 's') }))];
export const TORCHES = [{ value: false, label: 'No torches' }, { value: true, label: 'Torches' }];

export const options = {
	/** These are about the live part only: the next room starts plain again. */
	get canHaveLegs(): boolean {
		return hands.live !== null && HAS_LEGS.has(hands.live.recipe.kind);
	},
	get canHaveWindows(): boolean {
		return hands.live?.recipe.kind === 'room';
	},
	get styles() {
		return actions.subject ? STYLES[actions.subject] : undefined;
	},
	/** A ramp or a hallway: it has a width and sides. */
	get isWay(): boolean {
		return this.isRamp || actions.subject === 'hall';
	},
	get isRamp(): boolean {
		if (hands.live) return hands.live.recipe.kind === 'ramp';
		return hand.tool === 'build' && hand.line?.kind === 'ramp';
	},
	/** The slope is for the next piece, so it only shows when a next piece can come. */
	get hasSlope(): boolean {
		return this.isRamp && (!hands.live || lines.isAdding);
	},
	/** A torch, a bed or a trap: it has no material. */
	get isFitting(): boolean {
		return actions.subject === 'block' && isFitting(hands.live?.recipe.cell ?? hand.now.cell);
	},
	get isBlock(): boolean {
		return actions.subject === 'block' && !this.isRamp && !this.isFitting;
	},
	get materials() {
		return settings.data.materials.map(({ name, color }, value) => ({ value, label: name, color }));
	},
};
