// The one part that the player works on, on top of the saved base. The saved base always has the live part in it already,
// so nothing is lost, and Test and Construction see it too. Here it stays a part with handles.
import { pickUp, reopen } from '../../engine/build/pick-up.ts';
import type { Recipe } from '../../engine/build/recipe.ts';
import { NO_CELLS, overlayOf, settled, withCells } from '../../engine/build/world.ts';
import type { Live, State, World } from '../../engine/build/world.ts';
import type { Grid } from '../../engine/grid.ts';
import { store } from '../designs.svelte.ts';

/** What the hand has for each version of the base, so an undo also brings the live part back. */
const remembered = new WeakMap<Grid, State>();
/** What the player works on now, and the saved base that it goes with. */
let picked = $state.raw<{ of: Grid; state: State } | null>(null);
/** The same, in the middle of a drag. It is not saved yet. */
let moment = $state.raw<{ of: Grid; state: State } | null>(null);
let note = $state('');
let isDrawing = $state(false);
let lastId = 0;
/** Goes up each time the player takes another part. */
let turnCount = $state(0);

const resting = $derived<State>(picked?.of === store.grid ? picked.state : (remembered.get(store.grid) ?? { world: store.world, live: null }));
const now = $derived<State>(moment?.of === store.grid ? moment.state : resting);
const overlay = $derived(now.live && overlayOf(now.world, now.live));
const shown = $derived(overlay ? withCells(now.world.grid, overlay.cells) : now.world.grid);

function hold(state: State) {
	moment = null;
	picked = { of: store.grid, state };
	remembered.set(store.grid, state);
}

/** One step of the player. `before` is what undo goes back to. */
function act(next: State, before = resting) {
	remembered.set(store.grid, before);
	store.build(settled(next));
	hold(next);
}

/** Changes the live part. Each change is one step back. */
function change(edit: (live: Live) => Live) {
	const { live, world } = resting;
	const next = live && edit(live);
	if (next && next !== live) act({ world, live: { ...next, source: null } });
}

/** The live part becomes a part of the base like any other. */
function letGo() {
	turnCount++;
	hold({ world: store.world, live: null });
}

function freshId(): number {
	for (const id of store.world.built.keys()) lastId = Math.max(lastId, id);
	return ++lastId;
}

const newLive = (recipe: Recipe, more: Partial<Live> = {}): Live => ({ id: freshId(), recipe, riders: [], host: null, fit: 'top', supports: NO_CELLS, source: null, ...more });

export const hands = {
	/** The base without the live part, and the live part. */
	get now(): State {
		return now;
	},
	get live(): Live | null {
		return now.live;
	},
	/** The state before the drag that goes on now. */
	get resting(): State {
		return resting;
	},
	/** The base with the live part in it, also in the middle of a drag. */
	get grid(): Grid {
		return shown;
	},
	/** The saved base: all parts, with the live one. */
	get world(): World {
		return store.world;
	},
	owns: (index: number): boolean => overlay?.owned.has(index) ?? false,
	get ownCells(): number[] {
		return overlay ? [...overlay.owned.keys()] : [];
	},
	/** A sentence for the player about the last thing they did. */
	get note(): string {
		return note;
	},
	set note(text: string) {
		note = text;
	},
	/** True while a drag goes on. */
	get isDrawing(): boolean {
		return isDrawing;
	},
	set isDrawing(next: boolean) {
		isDrawing = next;
	},

	act,
	change,
	letGo,
	hold,
	freshId,
	newLive,
	begin(recipe: Recipe, more: Partial<Live> = {}) {
		turnCount++;
		act({ world: store.world, live: newLive(recipe, more) });
	},
	/** The same as long as the player works on the same part. */
	get session(): string {
		return `${store.open.id} ${turnCount}`;
	},
	/** Shows a state in the middle of a drag. */
	show: (state: State) => (moment = { of: store.grid, state }),
	/** Ends a drag as one step, or goes back when nothing changed. */
	finish(hasChanged: boolean) {
		if (hasChanged) act(now);
		else moment = null;
	},
	/** Gives back the pillars that came late. */
	complete(state: State) {
		store.complete(settled(state));
		hold(state);
	},
	pickUp(cells: Iterable<number>) {
		turnCount++;
		hold(pickUp(store.world, cells, freshId()));
	},
	reopen(id: number) {
		turnCount++;
		hold(reopen(store.world, id));
	},
	undo() {
		moment = null;
		note = '';
		store.undo();
	},
	redo() {
		moment = null;
		note = '';
		store.redo();
	},
};
