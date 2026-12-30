// The answers of the worker about the open base. Each one runs again when what it needs changes.
import type { Stage } from '../engine/cell.ts';
import { costOf, costOfGrowth } from '../engine/cost.ts';
import { growthOf } from '../engine/growth.ts';
import type { Guide } from '../engine/guide.ts';
import type { StabilityReport } from '../engine/stability.ts';
import { worstSupports } from '../engine/supports.ts';
import type { Support } from '../engine/supports.ts';
import { wrapPillar } from '../engine/wrap.ts';
import { ask } from '../worker/client.ts';
import { store } from './designs.svelte.ts';
import { router } from './router.svelte.ts';
import { settings } from './settings.svelte.ts';
import { workspace } from './workspace.svelte.ts';

let stability = $state.raw<StabilityReport | null>(null);
let guide = $state.raw<Guide | null>(null);
let supports = $state.raw<Support[] | null>(null);
let shownSupport = $state.raw<Support | null>(null);
let isBusy = $state(false);
let fallsInOther = $state(0);

const cost = $derived(costOf(store.grid.cells, settings.data));
/** What changes from the last horde to this one. Null on the first day. */
const growth = $derived(store.before && growthOf(store.before, store.grid));
const growthCost = $derived(store.before && growth && costOfGrowth(store.before, store.grid, growth, settings.data));
const hasUpgrades = $derived(cost.upgrades.some((amount) => amount > 0));

/** Call once, inside the first component. */
export function watchBase() {
	$effect(() => {
		const { grid } = store;
		supports = null;
		shownSupport = null;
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
		if (router.screen !== 'construction') return;
		const { grid } = store;
		void ask('guide', grid, settings.data, settings.tripSize, guideStart()).then((plan) => {
			if (plan && grid === store.open.grid) guide = plan;
		});
	});
}

/** What the build guide counts on. */
const guideStart = () => (store.open.startsEmpty ? null : store.before);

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
	get growth() {
		return growth;
	},
	get growthCost() {
		return growthCost;
	},
	/** The base that stands when the build guide starts. Null for an empty plot. */
	get guideStart() {
		return guideStart();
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
	/** The weakest supports near the ground. Null until the player asks for them. */
	get supports(): Support[] | null {
		return supports;
	},
	/** The support that is marked on the base. */
	get shownSupport(): Support | null {
		return shownSupport;
	},
	set shownSupport(support: Support | null) {
		shownSupport = support;
	},
	get isBusy(): boolean {
		return isBusy;
	},

	/** Returns a sentence for the player. */
	async addPillars(way: number[]): Promise<string> {
		const { grid } = store.open;
		const stage: Stage = workspace.stage;
		const result = await whileBusy(ask('pillars', grid, workspace.material, stage, settings.data, way));
		if (!result || grid !== store.open.grid) return '';
		if (!result.pillars) return 'No free place for a pillar. Move a fitting, or use a stronger material.';
		store.edit(result.grid);
		const added = `Added ${result.pillars} ${settings.data.materials[workspace.material].name.toLowerCase()} ${result.pillars === 1 ? 'pillar' : 'pillars'}.`;
		return result.left ? `${added} ${result.left} blocks still need support.` : `${added} Undo takes them out.`;
	},
	/** Returns every group that it found, not only the worst that the player sees. */
	async findSupports(): Promise<Support[]> {
		const { grid } = store.open;
		const found = await whileBusy(ask('supports', grid, workspace.stage, settings.data));
		if (!found || grid !== store.open.grid) return [];
		supports = worstSupports(found, grid.size);
		shownSupport = supports[0] ?? null;
		return found;
	},
	/** Puts plates around a support, and looks again. Returns a sentence for the player. */
	async wrap(support: Support): Promise<string> {
		const { material, upgradeTo } = workspace;
		const { grid, plates } = support.breaks.reduce(
			(done, index) => {
				const next = wrapPillar(done.grid, index, material, upgradeTo ?? material);
				return { grid: next.grid, plates: done.plates + next.plates };
			},
			{ grid: store.open.grid, plates: 0 },
		);
		if (!plates) return 'There is no room for plates here, or it has them already.';
		store.edit(grid);
		const found = await this.findSupports();
		const now = found.find(({ breaks }) => breaks.includes(support.breaks[0]));
		const gain = now ? `Now ${now.breaks.length} blocks must break here, not ${support.breaks.length}.` : 'Now no small group of blocks brings this down.';
		return `Added ${plates} plates. ${gain}`;
	},
};
