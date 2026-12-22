import type { ProductDef, WorkerDef } from '#catalog';
import { MILESTONE_MULT, MILESTONES } from '#config/progression/pace.ts';

/** The bonus for reaching team sizes or feature counts. */
export function milestoneMult(count: number): number {
	return MILESTONE_MULT ** MILESTONES.filter((mark) => count >= mark).length;
}

export function nextMilestone(count: number): number | null {
	return MILESTONES.find((mark) => count < mark) ?? null;
}

/** The part of the way from the last milestone to the next one, from 0 to 1. */
export function milestoneProgress(count: number): number {
	const next = nextMilestone(count);
	if (next === null) return 1;
	const last = [...MILESTONES].reverse().find((mark) => count >= mark) ?? 0;
	return (count - last) / (next - last);
}

/** The price of the next `amount` hires of one kind. */
export function hirePrice(worker: WorkerDef, owned: number, amount = 1): number {
	return Math.ceil(series(worker.baseCost, worker.costGrowth, owned, amount));
}

export function affordableHires(worker: WorkerDef, owned: number, money: number): number {
	return affordableSteps(worker.baseCost, worker.costGrowth, owned, money);
}

/** The code for the next `amount` features of a live product. */
export function featurePrice(product: ProductDef, level: number, amount = 1): number {
	return Math.ceil(series(product.featureCode, product.featureGrowth, level - 1, amount));
}

export function affordableFeatures(product: ProductDef, level: number, code: number): number {
	return affordableSteps(product.featureCode, product.featureGrowth, level - 1, code);
}

function series(base: number, growth: number, owned: number, amount: number): number {
	return (base * growth ** owned * (growth ** amount - 1)) / (growth - 1);
}

function affordableSteps(base: number, growth: number, owned: number, budget: number): number {
	const steps = Math.floor(Math.log((budget * (growth - 1)) / (base * growth ** owned) + 1) / Math.log(growth));
	if (steps <= 0) return 0;
	// The price rounds up, so the last step can be one too many.
	return Math.ceil(series(base, growth, owned, steps)) <= budget ? steps : steps - 1;
}
