// The Zombies screen: routes, "what if" changes, and horde damage.
import { airAt, copyGrid } from '../engine/grid.ts';
import type { Grid } from '../engine/grid.ts';
import { block } from '../engine/cell.ts';
import type { HordeReport } from '../engine/horde.ts';
import type { RouteReport, Side } from '../engine/routes.ts';
import { ask } from '../worker/client.ts';
import { store } from './designs.svelte.ts';
import { router } from './router.svelte.ts';
import { settings } from './settings.svelte.ts';
import { workspace } from './workspace.svelte.ts';

export type ZombieMode = 'routes' | 'damage';
/** What a tap on the base does. */
export type RouteTool = 'look' | 'spot' | 'take-out' | 'add';

let mode = $state<ZombieMode>('routes');
let tool = $state<RouteTool>('look');
let report = $state.raw<RouteReport | null>(null);
let isSearching = $state(false);
let lastSearch = 0;
/** Cells that "what if" changed, and what they become. */
let changes = $state.raw<ReadonlyMap<number, number>>(new Map());
let changedReport = $state.raw<RouteReport | null>(null);

/** Cells the player broke, or the horde run broke. */
let broken = $state.raw<number[]>([]);
let fell = $state.raw<number[]>([]);
let damaged = $state.raw<Grid | null>(null);
let horde = $state.raw<HordeReport | null>(null);
/** How many hits of the horde run are shown. */
let hitCount = $state(0);

const changedGrid = $derived.by(() => {
	if (!changes.size) return store.open.grid;
	const grid = copyGrid(store.open.grid);
	for (const [index, cell] of changes) grid.cells[index] = cell;
	return grid;
});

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
		if (router.screen !== 'zombies') return;
		const { spot, sides } = store.open;
		const { grid } = store;
		if (spot === null) {
			report = null;
			return;
		}
		isSearching = true;
		const search = ++lastSearch;
		void ask('routes', grid, workspace.stage, settings.data, spot, sides).then((found) => {
			// A newer search is on its way, so the old route stays until then.
			if (search !== lastSearch) return;
			isSearching = false;
			report = found;
		});
	});
	$effect(() => {
		const { spot, sides } = store.open;
		const grid = changedGrid;
		if (spot === null || !changes.size) {
			changedReport = null;
			return;
		}
		void ask('whatIf', grid, workspace.stage, settings.data, spot, sides).then((found) => {
			if (grid === changedGrid) changedReport = found;
		});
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

export const zombies = {
	get mode(): ZombieMode {
		return mode;
	},
	set mode(next: ZombieMode) {
		mode = next;
		tool = 'look';
	},
	get tool(): RouteTool {
		return tool;
	},
	set tool(next: RouteTool) {
		tool = next;
	},
	get report(): RouteReport | null {
		return report;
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

	setSpot(index: number) {
		store.change({ spot: index });
		tool = 'look';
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
		const { grid, spot, sides } = store.open;
		if (spot === null) return;
		clearDamage();
		isSearching = true;
		const result = await ask('horde', grid, workspace.stage, settings.data, spot, sides);
		isSearching = false;
		if (!result || grid !== store.open.grid) return;
		horde = result;
		showHits(result.hits.length ? 1 : 0);
	},
	showHits,
	repair: clearDamage,
};
