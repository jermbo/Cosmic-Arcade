// The build guide: which step is open, what is done, and what is left to gather.
import { addUp, costOf, costOfUpgrade, noMaterials } from '../engine/cost.ts';
import type { Materials } from '../engine/cost.ts';
import { firstMaterial, lastMaterial } from '../engine/cell.ts';
import { isSameKind } from '../engine/growth.ts';
import { markOf } from '../engine/guide.ts';
import type { Step } from '../engine/guide.ts';
import { analysis } from './analysis.svelte.ts';
import { store } from './designs.svelte.ts';
import { settings } from './settings.svelte.ts';

let chosen = $state<{ designId: string; at: number } | null>(null);

const steps = $derived(analysis.guide?.steps ?? []);
const isDone = (step: Step): boolean => step.cells.every(({ index }) => store.open.marks.has(markOf(step.kind, index)));
const firstOpen = $derived(steps.findIndex((step) => !isDone(step)));

/** The step the player went to. Without one: the first that is not done. */
const at = $derived.by(() => {
	const last = Math.max(0, steps.length - 1);
	if (chosen?.designId === store.open.id) return Math.min(last, chosen.at);
	return firstOpen < 0 ? last : firstOpen;
});

/** What the cells of a step cost: a build step pays the first material, an upgrade step pays the rest. */
function costOfStep(step: Step, only?: (index: number) => boolean): Materials {
	if (step.kind === 'dig' || step.kind === 'fitting' || step.kind === 'take-out') return noMaterials(settings.data);
	const { cells } = store.open.grid;
	const places = step.cells.filter(({ index }) => !only || only(index)).map(({ index }) => index);
	if (step.kind !== 'upgrade') return costOf(places.map((index) => cells[index]), settings.data).first;
	return places.reduce((sum, index) => addUp(sum, costOfUpgrade(materialBefore(index), lastMaterial(cells[index]), settings.data)), noMaterials(settings.data));
}

/** What a block is made of before its upgrade: from the last horde, or from a step of this build. */
function materialBefore(index: number): number {
	const cell = store.open.grid.cells[index];
	const old = analysis.guideStart?.cells[index];
	return old !== undefined && isSameKind(old, cell) ? lastMaterial(old) : firstMaterial(cell);
}

const used = $derived(steps.reduce((sum, step) => addUp(sum, costOfStep(step, (index) => store.open.marks.has(markOf(step.kind, index)))), noMaterials(settings.data)));
const needed = $derived.by(() => {
	const { first, upgrades } = (analysis.guideStart && analysis.growthCost) ?? analysis.cost;
	return addUp(first, upgrades);
});

/** One level of the base, with all steps that work on it. */
export interface Level {
	z: number;
	/** How much of it is done, from 0 to 1. */
	progress: number;
	/** The step to open for this level: the first one that is not done, or the first one. */
	stepAt: number;
}

const doneIn = (step: Step): number => step.cells.filter(({ index }) => store.open.marks.has(markOf(step.kind, index))).length;

/** From the lowest level to the highest one. */
const levels = $derived.by((): Level[] => {
	const known = new Map<number, { all: number; done: number; first: number; open: number | null }>();
	steps.forEach((step, position) => {
		const level = known.get(step.z) ?? { all: 0, done: 0, first: position, open: null };
		level.all += step.cells.length;
		level.done += doneIn(step);
		if (level.open === null && !isDone(step)) level.open = position;
		known.set(step.z, level);
	});
	return [...known].sort(([a], [b]) => a - b).map(([z, { all, done, first, open }]) => ({ z, progress: done / all, stepAt: open ?? first }));
});

export const construction = {
	get levels(): Level[] {
		return levels;
	},
	/** True when the guide was on a higher level already, and now goes back down for blocks that had to wait. */
	get isComingBack(): boolean {
		const { step } = this;
		if (step?.kind !== 'hang' && step?.kind !== 'upgrade') return false;
		return steps.slice(0, at).some((earlier) => earlier.z > step.z);
	},
	get steps(): Step[] {
		return steps;
	},
	get at(): number {
		return at;
	},
	get step(): Step | null {
		return steps[at] ?? null;
	},
	/** The part of the build that is done, from 0 to 1. */
	get progress(): number {
		const all = steps.reduce((sum, step) => sum + step.cells.length, 0);
		const done = steps.reduce((sum, step) => sum + doneIn(step), 0);
		return all ? done / all : 0;
	},
	get isFinished(): boolean {
		return steps.length > 0 && firstOpen < 0;
	},
	/** What the open step needs. */
	get carry(): Materials {
		return this.step ? costOfStep(this.step) : noMaterials(settings.data);
	},
	/** What the player has now: all that was gathered, without what is built in. */
	get inHand(): Materials {
		return store.open.gathered.map((amount, material) => Math.max(0, amount - used[material]));
	},
	/** What is still to gather for the blocks that are not built yet. */
	get left(): Materials {
		return needed.map((amount, material) => Math.max(0, amount - Math.max(used[material], store.open.gathered[material])));
	},
	get needed(): Materials {
		return needed;
	},

	isDone,
	goTo: (step: number) => (chosen = { designId: store.open.id, at: Math.max(0, Math.min(steps.length - 1, step)) }),
	flip(index: number) {
		if (!this.step) return;
		// The step before the change. Marks can move `at` to the next open step by itself.
		const here = at;
		const marks = new Set(store.open.marks);
		const mark = markOf(this.step.kind, index);
		if (!marks.delete(mark)) marks.add(mark);
		store.change({ marks });
		this.goTo(here);
	},
	/** Marks the whole step and goes on. A done step becomes open again. */
	finishStep() {
		const { step } = this;
		if (!step) return;
		const here = at;
		const wasDone = isDone(step);
		const marks = new Set(store.open.marks);
		for (const { index } of step.cells) {
			if (wasDone) marks.delete(markOf(step.kind, index));
			else marks.add(markOf(step.kind, index));
		}
		store.change({ marks });
		this.goTo(wasDone ? here : here + 1);
	},
	startAgain() {
		store.change({ marks: new Set() });
		this.goTo(0);
	},
	/** The player counts what is in the chest now. What is built in stays on top of it. */
	setInHand(material: number, amount: number) {
		store.change({ gathered: store.open.gathered.map((old, position) => (position === material ? used[material] + Math.max(0, Math.round(amount)) : old)) });
	},
};
