// The answers of the worker about the open base. Each one runs again when what it needs changes.
import type { Stage } from '../engine/cell.ts';
import { costOf } from '../engine/cost.ts';
import type { Guide } from '../engine/guide.ts';
import type { StabilityReport, WeakSpot } from '../engine/stability.ts';
import { ask } from '../worker/client.ts';
import { store } from './designs.svelte.ts';
import { router } from './router.svelte.ts';
import { settings } from './settings.svelte.ts';
import { workspace } from './workspace.svelte.ts';

let stability = $state.raw<StabilityReport | null>(null);
let guide = $state.raw<Guide | null>(null);
let weakSpots = $state.raw<WeakSpot[] | null>(null);
let shownSpot = $state<number | null>(null);
let isBusy = $state(false);
let fallsInOther = $state(0);

const cost = $derived(costOf(store.grid.cells, settings.data));
const hasUpgrades = $derived(cost.upgrades.some((amount) => amount > 0));

/** Call once, inside the first component. */
export function watchBase() {
	$effect(() => {
		const { grid } = store;
		weakSpots = null;
		shownSpot = null;
		void ask('check', grid, workspace.stage, settings.data).then((report) => {
			if (report && report.holds.length === store.open.grid.cells.length) stability = report;
		});
	});
	$effect(() => {
		if (!hasUpgrades) {
			fallsInOther = 0;
			return;
		}
		void ask('fallsInOther', store.grid, workspace.stage === 'first' ? 'last' : 'first', settings.data).then((falls) => (fallsInOther = falls ?? fallsInOther));
	});
	$effect(() => {
		if (router.screen !== 'build') return;
		const { grid } = store;
		void ask('guide', grid, settings.data, settings.tripSize).then((plan) => {
			if (plan && grid === store.open.grid) guide = plan;
		});
	});
}

async function whileBusy<Result>(work: Promise<Result>): Promise<Result> {
	isBusy = true;
	try {
		return await work;
	} finally {
		isBusy = false;
	}
}

export const analysis = {
	/** Null until the first check is done, or when it is about a plot of another size. */
	get stability(): StabilityReport | null {
		return stability?.holds.length === store.open.grid.cells.length ? stability : null;
	},
	get cost() {
		return cost;
	},
	/** True when some block gets a stronger material later. */
	get hasUpgrades(): boolean {
		return hasUpgrades;
	},
	/** How many blocks fall in the build that is not on the screen. */
	get fallsInOther(): number {
		return fallsInOther;
	},
	get guide(): Guide | null {
		return guide;
	},
	get weakSpots(): WeakSpot[] | null {
		return weakSpots;
	},
	/** The weak spot that is marked on the base. */
	get shownSpot(): number | null {
		return shownSpot;
	},
	set shownSpot(index: number | null) {
		shownSpot = index;
	},
	get isBusy(): boolean {
		return isBusy;
	},

	/** Returns a sentence for the player. */
	async addPillars(): Promise<string> {
		const { grid } = store.open;
		const stage: Stage = workspace.stage;
		const result = await whileBusy(ask('pillars', grid, workspace.material, stage, settings.data));
		if (!result || grid !== store.open.grid) return '';
		if (!result.pillars) return 'No free place for a pillar. Move a fitting, or use a stronger material.';
		store.edit(result.grid);
		const added = `Added ${result.pillars} ${settings.data.materials[workspace.material].name.toLowerCase()} ${result.pillars === 1 ? 'pillar' : 'pillars'}.`;
		return result.left ? `${added} ${result.left} blocks still need support.` : `${added} Undo takes them out.`;
	},
	async findWeakSpots() {
		const { grid } = store.open;
		const spots = await whileBusy(ask('weakSpots', grid, workspace.stage, settings.data));
		if (!spots || grid !== store.open.grid) return;
		weakSpots = spots;
		shownSpot = spots[0]?.index ?? null;
	},
};
