// Walk mode: the player picks a place, stands there, and walks through the base. Nothing here changes the base.
import { placeBody } from '../../engine/body.ts';
import type { Body } from '../../engine/body.ts';
import type { Target } from '../../engine/build/hand.ts';
import { store } from '../designs.svelte.ts';
import { router } from '../router.svelte.ts';
import { workspace } from '../workspace.svelte.ts';
import { zombies } from '../zombies.svelte.ts';
import { actions } from './actions.svelte.ts';
import { hands } from './live.svelte.ts';

/** The next click says where to stand. */
let isPlacing = $state(false);
/** The cell under the mouse where the player can stand. */
let aimed = $state<number | null>(null);
let start = $state.raw<Body | null>(null);
/** Where the last walk ended, and in which base. */
let last = $state.raw<{ base: string; index: number } | null>(null);

/** The free cell that a click means: on the floor, or in front of the wall. */
const cellOf = ({ index, next }: Target): number => next ?? index;
const lastPlace = (): number | null => (last?.base === store.open.id && placeBody(hands.grid, last.index) ? last.index : null);

function cancel() {
	isPlacing = false;
	aimed = null;
}

function letGoOfAll() {
	actions.done();
	hands.letGo();
	zombies.tool = 'look';
	workspace.showModel();
}

function standIn(index: number) {
	letGoOfAll();
	const body = placeBody(hands.grid, index);
	if (!body) {
		hands.note = 'There is no room to stand there. Try an open floor.';
		return;
	}
	cancel();
	start = body;
	router.openSheet('walk');
}

export const walking = {
	get isPlacing(): boolean {
		return isPlacing;
	},
	get aimed(): number | null {
		return aimed;
	},
	/** Where the walk starts. Null when the player does not walk. */
	get start(): Body | null {
		return router.sheet === 'walk' ? start : null;
	},
	get canGoBack(): boolean {
		return lastPlace() !== null;
	},
	ask() {
		letGoOfAll();
		isPlacing = true;
	},
	cancel,
	aimAt(target: Target | null) {
		const cell = target && cellOf(target);
		aimed = cell !== null && placeBody(hands.grid, cell) ? cell : null;
	},
	standAt: (target: Target) => standIn(cellOf(target)),
	goBack() {
		const index = lastPlace();
		if (index !== null) standIn(index);
	},
	/** With a key: right to where the mouse is. Without a mouse on the base, the player picks a place. */
	stepIn(target: Target | null) {
		if (target) standIn(cellOf(target));
		else this.ask();
	},
	/** The walk ended in this cell. */
	leftAt: (index: number) => (last = { base: store.open.id, index }),
	stepOut() {
		if (router.sheet === 'walk') router.closeSheet();
	},
};
