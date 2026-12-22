/** Plans the track ahead of the runner, one row of hazards at a time. Every row can be passed. */
import { pickFrom } from './random.ts';
import { legAfter, zoneAt } from './track.ts';
import { LANE_WIDTH, PATH_HALF, POWER, RAIL, RAMP, SPEED, TRACK } from './tuning.ts';
import type { HazardKind, Lane, Pickup, PowerId, Run, Side, Turn, WorldId } from './types.ts';

/** Meters between two looks ahead. */
const CHECK_EVERY = 6;

type RowKind = 'wall' | 'low' | 'high' | 'mixed' | 'gap' | 'ramp' | 'rail' | 'flip' | 'corner';

const LANES: readonly Lane[] = [-1, 0, 1];
const POWERS: readonly PowerId[] = ['magnet', 'shield', 'surge'];
/** The first rows show one move each. */
const FIRST_ROWS: readonly RowKind[] = ['wall', 'low', 'high', 'gap'];
const COMMON_ROWS: readonly RowKind[] = ['wall', 'wall', 'low', 'high', 'mixed', 'mixed', 'mixed', 'gap'];
/** Each world brings its own rows back in this order. Two flips put the runner back on the floor for the corner. */
const SPECIAL_ROWS: Record<WorldId, { every: number; order: readonly RowKind[] }> = {
	ring: { every: 4, order: ['ramp', 'rail'] },
	temple: { every: 5, order: ['flip', 'flip', 'corner'] },
};
/** These rows need more room after them. */
const LONG_REST: Partial<Record<RowKind, number>> = { flip: 1.8, ramp: 1.75, corner: 1.45, rail: 2.1 };

export const speedAt = (at: number) => Math.min(SPEED.top, SPEED.start + at * SPEED.perMeter);

export function planAhead(run: Run) {
	const { plan } = run;
	plan.checkAt = run.at + CHECK_EVERY;
	while (plan.nextRowAt < run.at + TRACK.viewAhead) addRow(run);
	addSlots(run, Math.min(plan.nextRowAt, run.at + TRACK.viewAhead));
	const isBehind = (end: number) => end < run.at - TRACK.keepBehind;
	run.hazards = run.hazards.filter((hazard) => !isBehind(hazard.end));
	run.pickups = run.pickups.filter((pickup) => !pickup.isTaken && !isBehind(pickup.at));
	run.gates = run.gates.filter((gate) => !isBehind(gate.at));
	run.corners = run.corners.filter((corner) => !isBehind(corner.at));
	run.spans = run.spans.filter((span) => !isBehind(span.end));
	run.slots = run.slots.filter((slot) => !isBehind(slot.at + TRACK.slotMeters[run.world]));
	run.legs = run.legs.filter((leg) => leg === run.leg || !isBehind(leg.end));
}

function addRow(run: Run) {
	const { plan } = run;
	const at = plan.nextRowAt;
	const kind = nextRowKind(run);
	rowBuilders[kind](run, at);
	plan.rows += 1;
	const rest = LONG_REST[kind] ?? 0.96 + run.random() * 0.26;
	plan.nextRowAt = at + speedAt(at) * rest;
	if (plan.nextRowAt > plan.nextPowerAt && !LONG_REST[kind]) addPower(run, at + speedAt(at) * rest * 0.5);
	addSlots(run, plan.nextRowAt);
}

function nextRowKind(run: Run): RowKind {
	const { plan, random, world } = run;
	if (plan.rows < FIRST_ROWS.length) return FIRST_ROWS[plan.rows];
	const { every, order } = SPECIAL_ROWS[world];
	if (plan.rows % every !== 0) return pickFrom(random, COMMON_ROWS);
	return order[plan.specials++ % order.length];
}

const rowBuilders: Record<RowKind, (run: Run, at: number) => void> = {
	wall(run, at) {
		// The very first wall blocks the middle, so the player learns to change lanes.
		const openLane = pickFrom(run.random, run.plan.rows === 0 ? ([-1, 1] as const) : LANES);
		for (const lane of LANES) if (lane !== openLane) addHazard(run, 'block', lane, at, 3.4);
		addShardLine(run, openLane, at - 6, 6);
	},
	low(run, at) {
		for (const lane of LANES) addHazard(run, 'low', lane, at, 1.1);
		addShardArc(run, pickFrom(run.random, LANES), at + 0.5, 2.2, 9);
	},
	high(run, at) {
		for (const lane of LANES) addHazard(run, 'high', lane, at, 1.2);
		addShardLine(run, pickFrom(run.random, LANES), at - 4, 5, 0.6);
	},
	mixed(run, at) {
		const passable = pickFrom(run.random, LANES);
		for (const lane of LANES) {
			const choices: readonly HazardKind[] = lane === passable ? ['low', 'high'] : ['block', 'block', 'low', 'high'];
			const kind = pickFrom(run.random, choices);
			addHazard(run, kind, lane, at, kind === 'block' ? 3.4 : 1.1);
		}
		addShardLine(run, passable, at - 13, 3);
	},
	gap(run, at) {
		const width = 6 + speedAt(at) * 0.14;
		breakPath(run, at, at + width, run.plan.side);
		addShardArc(run, pickFrom(run.random, LANES), at + width / 2, 2.4, width * 0.8);
	},
	ramp(run, at) {
		const lane = pickFrom(run.random, LANES);
		addHazard(run, 'ramp', lane, at, RAMP.meters);
		for (const other of LANES) addHazard(run, other === lane ? 'low' : 'block', other, at + 16, other === lane ? 1.1 : 3.4);
		addShardArc(run, lane, at + RAMP.meters + speedAt(at) * 0.48, 6, speedAt(at) * 0.7);
	},
	rail(run, at) {
		const lane = pickFrom(run.random, LANES);
		const length = speedAt(at) * 1.15;
		addHazard(run, 'rail', lane, at, length);
		addShardLine(run, lane, at + 5, Math.floor((length - 6) / 2.6), RAIL.height + 1);
		for (const other of LANES) if (other !== lane) addHazard(run, 'block', other, at + length * (0.35 + run.random() * 0.4), 3.4);
	},
	flip(run, at) {
		const nextSide: Side = run.plan.side ? 0 : 1;
		run.gates.push({ ...place(run, at), isUsed: false });
		breakPath(run, at + 14, at - 10, nextSide);
		run.plan.side = nextSide;
	},
	corner(run, at) {
		const { plan } = run;
		// Turn away from the last turn, so the track never crosses itself.
		const turn: Turn = plan.leg.yaw > 0.1 ? 'right' : plan.leg.yaw < -0.1 ? 'left' : pickFrom(run.random, ['left', 'right'] as const);
		run.corners.push({ ...place(run, at), turn, isDone: false });
		addShardLine(run, 0, at - 16, 5);
		addSlots(run, at - 14);
		plan.leg.end = at;
		const leg = legAfter(plan.leg, at, turn, plan.nextId++);
		run.legs.push(leg);
		run.spans.at(-1)!.end = at + PATH_HALF;
		plan.leg = leg;
		run.spans.push({ ...place(run, at + PATH_HALF), end: Infinity });
		plan.nextSlotAt = at + 16;
	},
};

function place(run: Run, at: number) {
	return { id: run.plan.nextId++, leg: run.plan.leg, side: run.plan.side, at };
}

function breakPath(run: Run, end: number, nextStart: number, nextSide: Side) {
	run.spans.at(-1)!.end = end;
	run.spans.push({ ...place(run, nextStart), side: nextSide, end: Infinity });
}

function addHazard(run: Run, kind: HazardKind, lane: Lane, at: number, length: number) {
	run.hazards.push({ ...place(run, at), kind, lane, end: at + length, isHit: false, isSmashed: false, isJudged: false });
}

function addPickup(run: Run, kind: Pickup['kind'], lane: Lane, at: number, height: number) {
	run.pickups.push({ ...place(run, at), kind, across: lane * LANE_WIDTH, height, isTaken: false });
}

function addShardLine(run: Run, lane: Lane, start: number, count: number, height = 1) {
	for (let index = 0; index < count; index++) addPickup(run, 'shard', lane, start + index * 2.6, height);
}

function addShardArc(run: Run, lane: Lane, middle: number, top: number, width: number) {
	for (let index = 0; index < 5; index++) {
		const part = index / 4 - 0.5;
		addPickup(run, 'shard', lane, middle + part * width, 1 + top * (1 - 4 * part * part));
	}
}

function addPower(run: Run, at: number) {
	run.plan.nextPowerAt = at + POWER.every * (0.8 + run.random() * 0.4);
	addPickup(run, pickFrom(run.random, POWERS), pickFrom(run.random, LANES), at, 1.2);
}

/** Fills the sides of the path with scenery, up to `end`. */
function addSlots(run: Run, end: number) {
	const { plan, world } = run;
	const length = TRACK.slotMeters[world];
	while (plan.nextSlotAt + length < end) {
		const { zone, count } = zoneAt(plan.nextSlotAt + length / 2);
		run.slots.push({ ...place(run, plan.nextSlotAt), side: 0, zone, variant: (plan.nextId + count) % 2 });
		plan.nextSlotAt += length;
	}
}
