// What the zombies do: the route, the places to fight from, "what if" changes, and horde damage.
// Build shows the route too, when the player turns it on.
import { untrack } from 'svelte';
import { airAt, copyGrid } from '../engine/grid.ts';
import type { Grid } from '../engine/grid.ts';
import { block } from '../engine/cell.ts';
import type { HordeReport } from '../engine/horde.ts';
import type { Route, RouteReport, Side } from '../engine/routes.ts';
import { MAX_SPOTS } from '../engine/save.ts';
import type { CombatSpot } from '../engine/save.ts';
import type { SpotReport } from '../engine/spots.ts';
import { ask } from '../worker/client.ts';
import { store } from './designs.svelte.ts';
import { router } from './router.svelte.ts';
import { settings } from './settings.svelte.ts';
import { walker } from './walker.svelte.ts';
import { workspace } from './workspace.svelte.ts';

export type ZombieMode = 'routes' | 'spots' | 'damage';
/** What a tap on the base does. */
export type ZombieTool = 'look' | 'new-spot' | 'move-spot' | 'take-out' | 'add';

let mode = $state<ZombieMode>('routes');
let tool = $state<ZombieTool>('look');
let report = $state.raw<RouteReport | null>(null);
let isSearching = $state(false);
let lastSearch = 0;
/** Cells that "what if" changed, and what they become. */
let changes = $state.raw<ReadonlyMap<number, number>>(new Map());
let changedReport = $state.raw<RouteReport | null>(null);
let showsShortcut = $state(false);

/** One for each spot, in the same order. */
let spotReports = $state.raw<(SpotReport | null)[]>([]);
/** The player looks at the base with their own eyes, from the spot. */
let isLooking = $state(false);

/** Cells the player broke, or the horde run broke. */
let broken = $state.raw<number[]>([]);
let fell = $state.raw<number[]>([]);
let damaged = $state.raw<Grid | null>(null);
let horde = $state.raw<HordeReport | null>(null);
/** How many hits of the horde run are shown. */
let hitCount = $state(0);

/** How many lists on the screen need the route and the reports. */
let followers = $state(0);
const isFollowed = $derived(followers > 0);
const isRouteShown = $derived(router.screen === 'test' || (router.screen === 'build' && (workspace.showsRoute || isFollowed)));

const changedGrid = $derived.by(() => {
	if (!changes.size) return store.grid;
	const grid = copyGrid(store.grid);
	for (const [index, cell] of changes) grid.cells[index] = cell;
	return grid;
});

/** Stays the same while the open base changes. */
const openId = $derived(store.open.id);

const shownRoute = $derived<Route | null>((changedReport ?? report)?.routes[0] ?? null);

function clearDamage() {
	broken = [];
	fell = [];
	damaged = null;
	horde = null;
	hitCount = 0;
}

/** Call once, inside the first component. */
export function watchZombies() {
	$effect(() => {
		void store.grid;
		changes = new Map();
		clearDamage();
	});
	$effect(() => {
		void openId;
		report = null;
		isLooking = false;
		showsShortcut = false;
	});
	$effect(() => {
		if (!isRouteShown) return;
		const { sides } = store.open;
		const { stand } = store;
		const { grid } = store;
		if (stand === null) {
			report = null;
			return;
		}
		isSearching = true;
		const search = ++lastSearch;
		void ask('routes', grid, workspace.stage, settings.data, stand, sides).then((found) => {
			// A newer search is on its way, so the old route stays until then.
			if (search !== lastSearch) return;
			isSearching = false;
			report = found;
		});
	});
	$effect(() => {
		const { stand } = store;
		const { sides } = store.open;
		const grid = changedGrid;
		if (stand === null || !changes.size) {
			changedReport = null;
			return;
		}
		void ask('whatIf', grid, workspace.stage, settings.data, stand, sides).then((found) => {
			if (grid === changedGrid) changedReport = found;
		});
	});
	$effect(() => {
		if (!isFollowed && (router.screen !== 'test' || mode !== 'spots')) return;
		const { spots, sides } = store.open;
		const { grid } = store;
		if (!spots.length) {
			spotReports = [];
			return;
		}
		void ask('spots', grid, workspace.stage, settings.data, spots.map((spot) => spot.index), sides).then((found) => {
			if (found && spots === store.open.spots && grid === store.grid) spotReports = found;
		});
	});
	$effect(() => {
		// The walk is about one route. With another one, it stops.
		void shownRoute;
		void router.screen;
		walker.stop();
	});
	$effect(() => {
		// What a tap does belongs to one screen.
		void router.screen;
		isLooking = false;
		tool = 'look';
	});
}

function showHits(count: number) {
	if (!horde) return;
	hitCount = Math.max(0, Math.min(horde.hits.length, count));
	const hits = horde.hits.slice(0, hitCount);
	broken = hits.map((hit) => hit.broken);
	fell = hits.flatMap((hit) => hit.fell);
	damaged = withoutCells(store.open.grid, [...broken, ...fell]);
}

function withoutCells(grid: Grid, gone: number[]): Grid {
	const next = copyGrid(grid);
	for (const index of gone) next.cells[index] = airAt(grid.size, index);
	return next;
}

const changeSpots = (spots: CombatSpot[], spotAt: number) => store.change({ spots, spotAt: Math.max(0, Math.min(spots.length - 1, spotAt)) });

export const zombies = {
	get mode(): ZombieMode {
		return mode;
	},
	set mode(next: ZombieMode) {
		mode = next;
		tool = 'look';
		isLooking = false;
		walker.stop();
	},
	get tool(): ZombieTool {
		return tool;
	},
	set tool(next: ZombieTool) {
		tool = next;
		isLooking = false;
	},
	/** True when the next tap on the base puts a spot down. */
	get placesSpot(): boolean {
		return tool === 'new-spot' || tool === 'move-spot';
	},
	get report(): RouteReport | null {
		return report;
	},
	/** The route that is on the screen: the one with the "what if" changes when there are any. */
	get route(): Route | null {
		return shownRoute;
	},
	get isSearching(): boolean {
		return isSearching;
	},
	get changedReport(): RouteReport | null {
		return changedReport;
	},
	get changes(): ReadonlyMap<number, number> {
		return changes;
	},
	get showsShortcut(): boolean {
		return showsShortcut;
	},
	set showsShortcut(next: boolean) {
		showsShortcut = next;
	},
	get spotReports(): (SpotReport | null)[] {
		return spotReports.length === store.open.spots.length ? spotReports : [];
	},
	get isLooking(): boolean {
		return isLooking;
	},
	set isLooking(next: boolean) {
		isLooking = next;
	},
	/** The base to show: with the "what if" changes, or with the damage. */
	get grid(): Grid {
		if (mode === 'damage') return damaged ?? store.open.grid;
		return changedGrid;
	},
	get broken(): number[] {
		return broken;
	},
	get fell(): number[] {
		return fell;
	},
	get horde(): HordeReport | null {
		return horde;
	},
	get hitCount(): number {
		return hitCount;
	},

	/** Starts to choose a place: the next tap on the base is a new spot. In Build, the player stays there. */
	askForSpot() {
		if (router.screen === 'test') this.mode = 'spots';
		tool = 'new-spot';
	},
	/** Puts a new spot here, or moves the open one. */
	placeSpot(index: number) {
		const { spots, spotAt } = store.open;
		if (tool === 'move-spot' && spots.length) changeSpots(spots.map((spot, at) => (at === spotAt ? { ...spot, index } : spot)), spotAt);
		else if (spots.length < MAX_SPOTS) changeSpots([...spots, { name: `Spot ${spots.length + 1}`, index }], spots.length);
		tool = 'look';
	},
	/** Makes this place the one that counts on horde night. */
	fightFrom(index: number) {
		const { spots, spotAt } = store.open;
		const known = spots.findIndex((spot) => spot.index === index);
		if (known >= 0) this.standAt(known);
		else if (spots.length < MAX_SPOTS) changeSpots([...spots, { name: `Fighting spot ${spots.length + 1}`, index }], spots.length);
		else changeSpots(spots.map((spot, at) => (at === spotAt ? { ...spot, index } : spot)), spotAt);
	},
	/** Keeps the route and the reports up to date in Build. Gives back what ends it. */
	follow(): () => void {
		untrack(() => followers++);
		return () => followers--;
	},
	standAt(at: number) {
		if (at !== store.open.spotAt) store.change({ spotAt: at });
	},
	renameSpot: (at: number, name: string) => changeSpots(store.open.spots.map((spot, position) => (position === at ? { ...spot, name } : spot)), store.open.spotAt),
	removeSpot(at: number) {
		const { spots, spotAt } = store.open;
		isLooking = false;
		changeSpots(spots.filter((_, position) => position !== at), at < spotAt ? spotAt - 1 : spotAt);
	},
	flipSide(side: Side) {
		const { sides } = store.open;
		const next = sides.includes(side) ? sides.filter((other) => other !== side) : [...sides, side];
		// The zombies must come from somewhere.
		if (next.length) store.change({ sides: next });
	},
	/** Tries a change. The same tap again takes it back. */
	tryChange(index: number) {
		const next = new Map(changes);
		if (next.has(index)) next.delete(index);
		else next.set(index, tool === 'take-out' ? airAt(store.open.grid.size, index) : block(workspace.material));
		changes = next;
	},
	forgetChanges: () => (changes = new Map()),
	keepChanges() {
		if (changes.size) store.edit(changedGrid);
	},
	watch() {
		if (shownRoute) walker.start(shownRoute.cells.length);
	},

	async breakBlock(index: number) {
		const grid = damaged ?? store.open.grid;
		if (horde) {
			horde = null;
			hitCount = 0;
		}
		const result = await ask('breakBlocks', grid, [index], workspace.stage, settings.data);
		if (!result || result.grid.size !== store.open.grid.size) return;
		broken = [...broken, index];
		fell = [...fell, ...result.fell];
		damaged = result.grid;
	},
	async runHorde() {
		const { grid, sides } = store.open;
		const { stand } = store;
		if (stand === null) return;
		clearDamage();
		isSearching = true;
		const result = await ask('horde', grid, workspace.stage, settings.data, stand, sides);
		isSearching = false;
		if (!result || grid !== store.open.grid) return;
		horde = result;
		showHits(result.hits.length ? 1 : 0);
	},
	showHits,
	repair: clearDamage,
};
