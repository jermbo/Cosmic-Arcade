/** What the runner touches: hazards, shards and power-ups. And what they almost touch. */
import { givePower, hasPower } from './powers.ts';
import { isInLane, multiplier } from './run.ts';
import { CHASE, CLOSE_CALL, LANE_WIDTH, POINTS, POWER } from './tuning.ts';
import type { Hazard, HazardKind, Pickup, Run } from './types.ts';

const HIT_SLOWDOWN = 0.62;

/** True when the runner gets past a hazard in their lane. */
const isClearOf: Record<HazardKind, (run: Run) => boolean> = {
	low: (run) => run.height > 0.8,
	high: (run) => run.slideLeft > 0 || run.height > 3,
	block: (run) => run.height > 3.6,
	ramp: () => true,
	rail: () => true,
};

export function meetHazards(run: Run) {
	if (run.isFalling || run.isOver) return;
	const hazard = run.hazards.find((candidate) => isTouching(run, candidate));
	if (!hazard) return;
	if (hasPower(run, 'surge')) return smash(run, hazard);
	if (run.safeLeft > 0) return;
	hazard.isHit = true;
	run.safeLeft = CHASE.safeAfterHit;
	if (hasPower(run, 'shield')) return useShield(run, hazard);
	run.danger += CHASE.hit;
	run.shakenLeft = CHASE.shakenSeconds;
	run.speed *= HIT_SLOWDOWN;
	run.events.push({ type: 'hit', hazard });
}

const isTouching = (run: Run, hazard: Hazard) =>
	!hazard.isHit && !hazard.isSmashed && hazard.side === run.side && hazard.leg === run.leg
	&& run.at > hazard.at - 0.35 && run.at < hazard.end + 0.2
	&& isInLane(run, hazard.lane) && (hasPower(run, 'surge') ? hazard.kind !== 'ramp' && hazard.kind !== 'rail' : !isClearOf[hazard.kind](run));

function smash(run: Run, hazard: Hazard) {
	hazard.isSmashed = true;
	run.stats.smashes += 1;
	run.stats.score += POINTS.smash * multiplier(run);
	run.events.push({ type: 'smash', hazard });
}

function useShield(run: Run, hazard: Hazard) {
	run.powers.shield -= 1;
	hazard.isSmashed = true;
	run.events.push({ type: 'unshield' }, { type: 'smash', hazard });
}

// --- Close calls: a dodge at the last moment brings the chaser nearer, and pays ------

export function passCloseCalls(run: Run) {
	if (run.isFalling || hasPower(run, 'surge')) return;
	for (const hazard of run.hazards) {
		if (hazard.isJudged || run.at < hazard.at) continue;
		hazard.isJudged = true;
		if (hazard.side === run.side && !hazard.isHit && run.safeLeft <= 0 && isCloseCall(run, hazard)) return countCloseCall(run);
	}
}

function isCloseCall(run: Run, hazard: Hazard) {
	const since = (moment: number) => run.seconds - moment;
	if (hazard.kind === 'block') return run.lastLane === hazard.lane && !isInLane(run, hazard.lane) && since(run.lastLaneAt) < CLOSE_CALL.lane;
	if (!isInLane(run, hazard.lane)) return false;
	if (hazard.kind === 'low') return run.height > 0.8 && since(run.lastJumpAt) < CLOSE_CALL.jump;
	return hazard.kind === 'high' && run.slideLeft > 0 && since(run.lastSlideAt) < CLOSE_CALL.slide;
}

function countCloseCall(run: Run) {
	run.danger = Math.min(0.97, run.danger + CHASE.closeCall);
	const points = POINTS.closeCall * multiplier(run);
	run.stats.closeCalls += 1;
	run.stats.score += points;
	run.events.push({ type: 'close', points });
}

// --- Shards and power-ups --------------------------------------------------------------

export function pickUp(run: Run, wasAt: number, seconds: number) {
	if (run.isFalling) return;
	for (const pickup of run.pickups) {
		if (pickup.isTaken || pickup.side !== run.side || pickup.leg !== run.leg) continue;
		if (hasPower(run, 'magnet') && pickup.kind === 'shard') pullIn(run, pickup, seconds);
		if (isReached(run, pickup, wasAt)) take(run, pickup);
	}
}

function pullIn(run: Run, pickup: Pickup, seconds: number) {
	const ahead = pickup.at - run.at;
	if (ahead < -2 || ahead > POWER.magnetReach) return;
	const pull = 1 - Math.exp(-11 * seconds);
	pickup.across += (run.across - pickup.across) * pull;
	pickup.height += (run.height + 1 - pickup.height) * pull;
}

const isReached = (run: Run, pickup: Pickup, wasAt: number) =>
	pickup.at > wasAt - 1 && pickup.at < run.at + 1
	&& Math.abs(pickup.across - run.across) < LANE_WIDTH * 0.52
	&& Math.abs(run.height + 1 - pickup.height) < 1.7;

function take(run: Run, pickup: Pickup) {
	pickup.isTaken = true;
	if (pickup.kind !== 'shard') return givePower(run, pickup.kind);
	run.stats.shards += 1;
	run.stats.score += POINTS.shard * multiplier(run);
	run.events.push({ type: 'shard', pickup });
}
