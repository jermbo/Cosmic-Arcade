/** A run: what the player can do, and one step of time. */
import { meetHazards, passCloseCalls, pickUp } from './contact.ts';
import { planAhead, speedAt } from './planner.ts';
import { hasPower, spendPowers } from './powers.ts';
import { createRandom } from './random.ts';
import { zoneAt } from './track.ts';
import { CHASE, CORNER, LANE_WIDTH, MOVES, POINTS, POWER, RAIL, RAMP, SPEED, TRACK } from './tuning.ts';
import type { Action, EndReason, Hazard, Lane, Leg, PowerLevels, Run, RunStats, WorldId } from './types.ts';

const FALL_DEPTH = -10;

const freshStats = (): RunStats => ({
	distance: 0, score: 0, shards: 0, closeCalls: 0, jumps: 0, slides: 0, flips: 0,
	corners: 0, railMeters: 0, powers: 0, smashes: 0, tripleSeconds: 0,
});

export function createRun(world: WorldId, seed: number, levels: PowerLevels = { magnet: 0, shield: 0, surge: 0 }): Run {
	const leg: Leg = { id: 0, start: 0, end: Infinity, x: 0, z: 0, yaw: 0 };
	const run: Run = {
		world, levels, random: createRandom(seed),
		seconds: 0, at: 0, speed: SPEED.start, leg,
		lane: 0, across: 0, acrossSpeed: 0,
		height: 0, climbSpeed: 0, isGrounded: true, isGrinding: false, isFalling: false,
		slideLeft: 0, jumpWaiting: 0, slideWaiting: 0, turnWaiting: false,
		safeLeft: 0, shakenLeft: 0,
		side: 0, flips: 0, flipShare: 1, turnShare: 1, lastTurn: 'left',
		danger: 0, powers: { magnet: 0, shield: 0, surge: 0 },
		isOver: false, endReason: null, stats: freshStats(),
		lastLaneAt: -9, lastLane: 0, lastJumpAt: -9, lastSlideAt: -9,
		legs: [leg], hazards: [], pickups: [], gates: [], corners: [], slots: [],
		spans: [{ id: 1, leg, side: 0, at: -60, end: Infinity }],
		plan: { leg, side: 0, nextRowAt: TRACK.firstRowAt, nextSlotAt: -TRACK.slotMeters[world] / 2, nextPowerAt: 190, checkAt: 0, rows: 0, specials: 0, nextId: 2 },
		events: [],
	};
	planAhead(run);
	return run;
}

/** An empty track that never ends, to show the hero in the locker. */
export function createParade(world: WorldId): Run {
	const run = createRun(world, 1);
	Object.assign(run, { hazards: [], pickups: [], gates: [], corners: [], slots: [], legs: [run.leg] });
	run.leg.end = Infinity;
	run.spans = [{ id: 1, leg: run.leg, side: 0, at: -60, end: Infinity }];
	Object.assign(run.plan, { leg: run.leg, side: 0, nextRowAt: Infinity, nextSlotAt: -TRACK.slotMeters[world] / 2 });
	planAhead(run);
	return run;
}

/** How many times the score counts now: closer is worth more, but not right after a hit. */
export function multiplier(run: Run): 1 | 2 | 3 {
	if (run.shakenLeft > 0) return 1;
	if (run.danger >= CHASE.triple) return 3;
	return run.danger >= CHASE.double ? 2 : 1;
}

// --- What the player can do ---------------------------------------------------

export function act(run: Run, action: Action) {
	if (run.isOver || run.isFalling) return;
	if (action === 'jump') run.jumpWaiting = MOVES.memorySeconds;
	else if (action === 'slide') askToSlide(run);
	else if (nextCorner(run)?.turn === action) run.turnWaiting = true;
	else changeLane(run, action === 'left' ? -1 : 1);
}

/** The corner the runner can turn at right now, if any. */
export function nextCorner(run: Run) {
	return run.corners.find((corner) => {
		const ahead = corner.at - run.at;
		return !corner.isDone && corner.leg === run.leg && ahead < run.speed * CORNER.earlySeconds && ahead > -CORNER.lateMeters;
	});
}

function changeLane(run: Run, step: number) {
	const lane = Math.max(-1, Math.min(1, run.lane + step)) as Lane;
	if (lane === run.lane) return;
	run.lastLane = run.lane;
	run.lastLaneAt = run.seconds;
	run.lane = lane;
	run.events.push({ type: 'lane' });
}

function askToSlide(run: Run) {
	if (run.isGrounded) return startSlide(run);
	run.climbSpeed = Math.min(run.climbSpeed, MOVES.dive);
	run.slideWaiting = 1;
}

function startSlide(run: Run) {
	run.slideLeft = MOVES.slideSeconds;
	run.slideWaiting = 0;
	run.lastSlideAt = run.seconds;
	run.stats.slides += 1;
	run.events.push({ type: 'slide' });
}

// --- One step of time -----------------------------------------------------------

export function stepRun(run: Run, seconds: number) {
	if (run.isOver) return;
	const wasAt = run.at;
	run.seconds += seconds;
	countDown(run, seconds);
	moveForward(run, seconds);
	moveAcross(run, seconds);
	moveUpAndDown(run, seconds);
	passGates(run);
	passCorners(run);
	passCloseCalls(run);
	meetHazards(run);
	pickUp(run, wasAt, seconds);
	keepScore(run, wasAt, seconds);
	if (run.at > run.plan.checkAt) planAhead(run);
	if (run.danger >= 1) endRun(run, 'caught');
}

function countDown(run: Run, seconds: number) {
	const less = (left: number) => Math.max(0, left - seconds);
	run.slideLeft = less(run.slideLeft);
	run.jumpWaiting = less(run.jumpWaiting);
	run.slideWaiting = less(run.slideWaiting);
	run.safeLeft = less(run.safeLeft);
	run.shakenLeft = less(run.shakenLeft);
	run.flipShare = Math.min(1, run.flipShare + seconds / MOVES.flipSeconds);
	run.turnShare = Math.min(1, run.turnShare + seconds / MOVES.turnSeconds);
	run.danger = Math.max(0, run.danger - CHASE.fadePerSecond * seconds);
	spendPowers(run, seconds);
}

function moveForward(run: Run, seconds: number) {
	const surge = hasPower(run, 'surge') ? POWER.surgeSpeed : 1;
	run.speed += (speedAt(run.at) * surge - run.speed) * (1 - Math.exp(-SPEED.recover * surge * seconds));
	run.at += run.speed * seconds;
}

function moveAcross(run: Run, seconds: number) {
	const before = run.across;
	const goal = run.lane * LANE_WIDTH;
	run.across = goal + (run.across - goal) * Math.exp(-MOVES.laneRate * seconds);
	run.acrossSpeed = (run.across - before) / seconds;
}

function moveUpAndDown(run: Run, seconds: number) {
	if (run.isFalling) return fall(run, seconds);
	if (hasPower(run, 'surge')) return hover(run, seconds);
	if (run.isGrounded && run.jumpWaiting > 0) jump(run);
	if (rideHazard(run, seconds)) return;
	if (!run.isGrounded) flyOn(run, seconds);
	else if (!hasPathBelow(run)) startFall(run);
}

/** Surge carries the runner over gaps. */
function hover(run: Run, seconds: number) {
	run.height += (POWER.surgeHover - run.height) * (1 - Math.exp(-8 * seconds));
	Object.assign(run, { climbSpeed: 0, isGrounded: false, isGrinding: false, jumpWaiting: 0 });
}

const hasPathBelow = (run: Run) =>
	run.spans.some((span) => span.side === run.side && run.at > span.at - 0.7 && run.at < span.end + 0.7);

function jump(run: Run) {
	run.lastJumpAt = run.seconds;
	run.stats.jumps += 1;
	launch(run, MOVES.jump, 'jump');
}

function launch(run: Run, speed: number, type: 'jump' | 'ramp') {
	Object.assign(run, { climbSpeed: speed, isGrounded: false, isGrinding: false, slideLeft: 0, jumpWaiting: 0 });
	run.events.push({ type });
}

function flyOn(run: Run, seconds: number) {
	run.climbSpeed -= MOVES.gravity * seconds;
	run.height += run.climbSpeed * seconds;
	if (run.height > 0) return;
	if (!hasPathBelow(run)) return startFall(run);
	Object.assign(run, { height: 0, climbSpeed: 0, isGrounded: true });
	run.events.push({ type: 'land' });
	if (run.slideWaiting > 0) startSlide(run);
}

// Ramps and rails carry the runner. Both sit in one lane.
function rideHazard(run: Run, seconds: number): boolean {
	const ride = run.hazards.find((hazard) => (hazard.kind === 'ramp' || hazard.kind === 'rail')
		&& hazard.side === run.side && isInLane(run, hazard.lane) && run.at >= hazard.at && run.at <= hazard.end);
	if (!ride) return leaveRail(run);
	return ride.kind === 'ramp' ? rideRamp(run, ride) : rideRail(run, ride, seconds);
}

const isRising = (run: Run) => !run.isGrounded && run.climbSpeed > 0;

function rideRamp(run: Run, ramp: Hazard): boolean {
	if (isRising(run) || run.height > RAMP.height + 0.3) return false;
	const share = (run.at - ramp.at) / (ramp.end - ramp.at);
	Object.assign(run, { height: share * RAMP.height, isGrounded: true, climbSpeed: 0 });
	if (run.at + run.speed / 60 >= ramp.end) launch(run, MOVES.ramp, 'ramp');
	return true;
}

function rideRail(run: Run, rail: Hazard, seconds: number): boolean {
	const top = RAIL.height * Math.min(1, (run.at - rail.at) / RAIL.rampMeters);
	if (isRising(run) || run.height > top + 0.12) return false;
	if (!run.isGrinding) run.events.push({ type: 'rail' });
	run.height = Math.min(top, run.height + RAIL.climbPerSecond * seconds);
	Object.assign(run, { isGrounded: true, isGrinding: true, climbSpeed: 0 });
	run.stats.railMeters += run.speed * seconds;
	return true;
}

function leaveRail(run: Run): boolean {
	if (!run.isGrinding) return false;
	Object.assign(run, { isGrinding: false, isGrounded: false, climbSpeed: MOVES.railHop });
	return false;
}

export const isInLane = (run: Run, lane: number) => Math.abs(run.across - lane * LANE_WIDTH) < LANE_WIDTH * 0.52;

function startFall(run: Run) {
	Object.assign(run, { isFalling: true, isGrounded: false });
	run.events.push({ type: 'fall' });
}

function fall(run: Run, seconds: number) {
	run.climbSpeed -= MOVES.gravity * 0.7 * seconds;
	run.height += run.climbSpeed * seconds;
	if (run.height < FALL_DEPTH) endRun(run, 'fell');
}

function passGates(run: Run) {
	const gate = run.gates.find((candidate) => !candidate.isUsed && run.at >= candidate.at);
	if (!gate || run.isFalling) return;
	gate.isUsed = true;
	run.side = run.side ? 0 : 1;
	run.flips += 1;
	run.stats.flips += 1;
	run.flipShare = 0;
	run.safeLeft = Math.max(run.safeLeft, MOVES.flipSeconds);
	Object.assign(run, { height: Math.max(run.height, 0.1), climbSpeed: MOVES.jump, isGrounded: false, slideLeft: 0 });
	run.events.push({ type: 'flip' });
}

function passCorners(run: Run) {
	const corner = run.corners.find((candidate) => !candidate.isDone && candidate.leg === run.leg && run.at >= candidate.at);
	if (!corner || run.isFalling) return;
	if (run.turnWaiting || hasPower(run, 'surge')) return turnAt(run, corner);
	if (run.at > corner.at + CORNER.lateMeters) endRun(run, 'wall');
}

function turnAt(run: Run, corner: Run['corners'][number]) {
	const isLeft = corner.turn === 'left';
	const past = run.at - corner.at;
	const next = run.legs.find((leg) => leg.start === corner.at)!;
	corner.isDone = true;
	run.leg = next;
	// The runner stays on the same spot. Only the names of forward and sideways swap.
	run.at = corner.at + (isLeft ? -run.across : run.across);
	run.across = isLeft ? past : -past;
	run.lane = Math.round(run.across / LANE_WIDTH) as Lane;
	run.turnWaiting = false;
	run.turnShare = 0;
	run.lastTurn = corner.turn;
	run.safeLeft = Math.max(run.safeLeft, 0.4);
	run.stats.corners += 1;
	run.events.push({ type: 'turn', turn: corner.turn });
}

function keepScore(run: Run, wasAt: number, seconds: number) {
	const { stats } = run;
	const times = multiplier(run);
	stats.distance = Math.max(stats.distance, run.at);
	stats.score += Math.max(0, run.at - wasAt) * POINTS.perMeter * times;
	if (times === 3) stats.tripleSeconds += seconds;
	const zone = zoneAt(run.at).count;
	if (zone !== zoneAt(wasAt).count && run.at > wasAt) run.events.push({ type: 'zone', zone: zoneAt(run.at).zone });
}

function endRun(run: Run, reason: EndReason) {
	if (run.isOver) return;
	run.isOver = true;
	run.endReason = reason;
	run.events.push({ type: 'over', reason });
}
