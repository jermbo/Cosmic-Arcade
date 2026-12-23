/** Plays by itself: the moving picture behind the menu, and the player in the tests. */
import { act, isInLane, nextCorner } from './run.ts';
import { LANE_WIDTH } from './tuning.ts';
import type { Lane, Run } from './types.ts';

const LANES: readonly Lane[] = [-1, 0, 1];
const REACTION = { hazard: 0.2, edge: 0.1 };

export function steerByItself(run: Run) {
	if (run.isOver || run.isFalling) return;
	const corner = nextCorner(run);
	if (corner && !run.turnWaiting) return act(run, corner.turn);
	const isSettled = Math.abs(run.across - run.lane * LANE_WIDTH) < 0.4;
	const lane = pickLane(run);
	if (!corner && lane !== run.lane && isSettled) act(run, lane > run.lane ? 'right' : 'left');
	dodge(run);
}

const secondsTo = (run: Run, at: number) => (at - run.at) / run.speed;

function pickLane(run: Run): Lane {
	const ahead = run.hazards.filter((hazard) => hazard.leg === run.leg && hazard.side === run.side && hazard.end > run.at);
	const row = ahead.find((hazard) => hazard.kind !== 'rail') ?? ahead[0];
	if (!row) return run.lane;
	const cost = (lane: Lane) => {
		const inLane = ahead.filter((hazard) => hazard.lane === lane && hazard.at < row.at + 5);
		const isBlocked = inLane.some((hazard) => hazard.kind === 'block');
		const isRide = inLane.some((hazard) => hazard.kind === 'ramp' || hazard.kind === 'rail');
		const shards = run.pickups.filter((pickup) => pickup.side === run.side && Math.abs(pickup.across - lane * LANE_WIDTH) < 1 && Math.abs(pickup.at - row.at) < 12).length;
		return (isBlocked ? 100 : 0) - (isRide ? 20 : 0) - shards + Math.abs(lane - run.lane) * 0.5;
	};
	return LANES.reduce((best, lane) => (cost(lane) < cost(best) ? lane : best), run.lane);
}

function dodge(run: Run) {
	const next = run.hazards.find((hazard) => hazard.leg === run.leg && hazard.side === run.side && hazard.end > run.at
		&& (hazard.kind === 'low' || hazard.kind === 'high') && isInLane(run, hazard.lane));
	if (next && secondsTo(run, next.at) < REACTION.hazard) {
		if (next.kind === 'low' && run.isGrounded) act(run, 'jump');
		if (next.kind === 'high' && run.slideLeft <= 0) act(run, 'slide');
	}
	if (!run.isGrounded) return;
	const span = run.spans.find((candidate) => candidate.side === run.side && candidate.at <= run.at && candidate.end > run.at);
	if (!span) return;
	// A path that ends at a gate or a corner goes on in another direction.
	const goesOn = run.gates.some((gate) => !gate.isUsed && gate.at <= span.end) || run.corners.some((corner) => !corner.isDone && corner.at <= span.end);
	if (!goesOn && secondsTo(run, span.end) < REACTION.edge) act(run, 'jump');
}
