/** Power-ups: what they are, how long they last, and what an upgrade costs. */
import type { PowerId, Run } from './types.ts';

const LANDING_SECONDS = 0.9;

export interface PowerInfo {
	id: PowerId;
	name: string;
	about: string;
	/** Seconds at each level. The shield counts hits instead. */
	strength: readonly number[];
	unit: 'seconds' | 'hits';
	prices: readonly number[];
}

export const POWERS: readonly PowerInfo[] = [
	{ id: 'magnet', name: 'Magnet', about: 'Pulls in shards from every lane.', strength: [7, 9, 11, 13, 16], unit: 'seconds', prices: [150, 350, 700, 1200] },
	{ id: 'shield', name: 'Shield', about: 'Takes the next hit for you.', strength: [1, 2, 3], unit: 'hits', prices: [500, 1400] },
	{ id: 'surge', name: 'Surge', about: 'Fly ahead and smash through everything.', strength: [2.4, 2.9, 3.4, 3.9, 4.6], unit: 'seconds', prices: [200, 450, 900, 1500] },
];

export const powerInfo = (id: PowerId) => POWERS.find((power) => power.id === id)!;
export const powerStrength = (id: PowerId, level: number) => {
	const { strength } = powerInfo(id);
	return strength[Math.min(level, strength.length - 1)];
};

export const hasPower = (run: Run, id: PowerId) => run.powers[id] > 0;

export function givePower(run: Run, id: PowerId) {
	run.powers[id] = powerStrength(id, run.levels[id]);
	run.stats.powers += 1;
	run.events.push({ type: 'power', power: id });
}

export function spendPowers(run: Run, seconds: number) {
	const hadSurge = hasPower(run, 'surge');
	run.powers.magnet = Math.max(0, run.powers.magnet - seconds);
	run.powers.surge = Math.max(hadSurge && !canLand(run) ? 0.01 : 0, run.powers.surge - seconds);
	if (!hadSurge || hasPower(run, 'surge')) return;
	run.safeLeft = Math.max(run.safeLeft, 1);
	Object.assign(run, { climbSpeed: 6, isGrounded: false });
	run.events.push({ type: 'surgeEnd' });
}

/** A surge holds on until there is solid path below and ahead, so it never drops the runner into a gap. */
const canLand = (run: Run) =>
	run.spans.some((span) => span.side === run.side && span.at <= run.at && span.end > run.at + run.speed * LANDING_SECONDS);
