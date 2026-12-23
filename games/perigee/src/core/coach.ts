/** The first run teaches each move right when it is needed. */
import { LANE_WIDTH } from './tuning.ts';
import type { Run } from './types.ts';

export type LessonId = 'lane' | 'jump' | 'slide' | 'gap' | 'rail' | 'corner' | 'flip';

export interface Lesson {
	touch: string;
	keys: string;
}

export const LESSONS: Record<LessonId, Lesson> = {
	lane: { touch: 'Swipe left or right to change lanes', keys: 'Press ← or → to change lanes' },
	jump: { touch: 'Swipe up to jump', keys: 'Press ↑ or Space to jump' },
	slide: { touch: 'Swipe down to slide', keys: 'Press ↓ to slide' },
	gap: { touch: 'Swipe up to jump the gap', keys: 'Press ↑ to jump the gap' },
	rail: { touch: 'Ride the rail', keys: 'Ride the rail' },
	corner: { touch: 'Swipe into the turn', keys: 'Press the arrow of the turn' },
	flip: { touch: 'Run into the gate to flip gravity', keys: 'Run into the gate to flip gravity' },
};

const TEACH_AHEAD_SECONDS = 1.15;

interface Teachable {
	lesson: LessonId;
	at: number;
}

/** The lesson for what comes next, if the player has not had it yet. */
export function nextLesson(run: Run, learned: readonly LessonId[]): Teachable | null {
	const limit = run.at + run.speed * TEACH_AHEAD_SECONDS;
	const isNear = ({ lesson, at }: Teachable) => !learned.includes(lesson) && at > run.at && at < limit;
	return teachables(run).filter(isNear).sort((one, other) => one.at - other.at)[0] ?? null;
}

function teachables(run: Run): Teachable[] {
	const inLane = run.hazards.filter((hazard) => hazard.side === run.side && hazard.leg === run.leg && Math.abs(hazard.lane * LANE_WIDTH - run.across) < 1);
	const of = (kind: string, lesson: LessonId): Teachable[] => inLane.filter((hazard) => hazard.kind === kind).map(({ at }) => ({ lesson, at }));
	const edges = run.spans
		.filter((span) => span.side === run.side && span.leg === run.leg && span.end < Infinity)
		.filter((span) => !run.gates.some((gate) => gate.at <= span.end && gate.at > span.end - 30) && !run.corners.some((corner) => Math.abs(corner.at - span.end) < 10));
	return [
		...of('block', 'lane'), ...of('low', 'jump'), ...of('high', 'slide'),
		...edges.map(({ end }) => ({ lesson: 'gap' as const, at: end })),
		...run.hazards.filter((hazard) => hazard.kind === 'rail').map(({ at }) => ({ lesson: 'rail' as const, at })),
		...run.corners.filter((corner) => !corner.isDone).map(({ at }) => ({ lesson: 'corner' as const, at })),
		...run.gates.filter((gate) => !gate.isUsed).map(({ at }) => ({ lesson: 'flip' as const, at })),
	];
}
