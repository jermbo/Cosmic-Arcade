import { sleepyTee } from './01-sleepy-tee.ts';
import { fourCorners } from './02-four-corners.ts';
import { tankerAlley } from './03-tanker-alley.ts';
import { marketCross } from './04-market-cross.ts';
import { theWhirl } from './05-the-whirl.ts';
import { gridlockGrand } from './06-gridlock-grand.ts';
import type { CarId } from '../config.ts';
import type { FactId, GoalDef, JobDef, JobRule, LevelDef, TopperId } from './types.ts';

/** The junctions, in the order of play. To add one, make a file like the others and add it here. */
export const LEVELS: LevelDef[] = [sleepyTee, fourCorners, tankerAlley, marketCross, theWhirl, gridlockGrand];

/** The names of the roof toppers. */
export const TOPPERS: Record<TopperId, string> = { cone: 'Ice cream', lights: 'Traffic light', duck: 'Rubber duck', party: 'Party hat', globe: 'Small world', crown: 'Crown' };

export interface RunStats {
	money: number;
	bestChain: number;
	wrecks: number;
	bonus: { bus: number; tanker: number; barrel: number };
	facts: Record<FactId, number>;
	car: CarId;
}

const BONUS_NAMES = { bus: ['bus', 'buses'], tanker: ['tanker', 'tankers'], barrel: ['barrel', 'barrels'] } as const;

export function goalText(goal: GoalDef): string {
	switch (goal.kind) {
		case 'money':
			return `Reach ${formatMoney(goal.target)}`;
		case 'chain':
			return `Chain ${goal.target} hits`;
		case 'wrecks':
			return `Wreck ${goal.target} vehicles`;
		case 'bonus':
			return goal.what === 'barrel'
				? `Blow up ${goal.target} ${BONUS_NAMES.barrel[goal.target === 1 ? 0 : 1]}`
				: `Wreck ${goal.target} ${BONUS_NAMES[goal.what][goal.target === 1 ? 0 : 1]}`;
	}
}

export function goalValue(goal: GoalDef, stats: RunStats): number {
	switch (goal.kind) {
		case 'money':
			return stats.money;
		case 'chain':
			return stats.bestChain;
		case 'wrecks':
			return stats.wrecks;
		case 'bonus':
			return stats.bonus[goal.what];
	}
}

export function goalDone(goal: GoalDef, stats: RunStats): boolean {
	return goalValue(goal, stats) >= goal.target;
}

function ruleDone(rule: JobRule, facts: Record<FactId, number>, car: CarId): boolean {
	if ('car' in rule) return rule.car === car;
	return 'atLeast' in rule ? facts[rule.of] >= rule.atLeast : facts[rule.of] <= rule.atMost;
}

/** True when all the rules of an odd job hold. Ask at the end of the run: a limit can still break before that. */
export function jobDone(job: JobDef, facts: Record<FactId, number>, car: CarId): boolean {
	return job.rules.every((rule) => ruleDone(rule, facts, car));
}

/** True when this run can no longer do the job: the car is wrong, or a limit is passed. */
export function jobLost(job: JobDef, facts: Record<FactId, number>, car: CarId): boolean {
	return job.rules.some((rule) => !('atLeast' in rule) && !ruleDone(rule, facts, car));
}

/** How far a run is with a job, such as "2 / 4". Empty when the job has nothing to count. */
export function jobCount(job: JobDef, facts: Record<FactId, number>): string {
	const rule = job.rules.find((r) => 'atLeast' in r);
	if (!rule || !('atLeast' in rule) || rule.atLeast === 1) return '';
	const value = Math.min(facts[rule.of], rule.atLeast);
	return rule.of === 'money' ? formatMoney(value) : `${value} / ${rule.atLeast}`;
}

export function formatMoney(value: number): string {
	return '$' + Math.round(value).toLocaleString('en-US');
}
