/** Goals: three at a time. A finished goal pays shards and makes room for the next one. */
import type { RunStats } from './types.ts';

export interface GoalPlan {
	id: string;
	/** What to do. The number goes where the # is. */
	text: string;
	/** 'run' must happen in one run. 'total' adds up over many runs. */
	scope: 'run' | 'total';
	count: keyof RunStats;
	targets: readonly number[];
}

/** New goals come up in this order. Each time around, a goal gets harder. */
export const GOALS: readonly GoalPlan[] = [
	{ id: 'far', text: 'Run # m in one run', scope: 'run', count: 'distance', targets: [400, 900, 1600, 2600, 4000, 6000] },
	{ id: 'shards', text: 'Pick up # shards', scope: 'total', count: 'shards', targets: [60, 200, 450, 900, 1800, 3500] },
	{ id: 'close', text: 'Make # close calls in one run', scope: 'run', count: 'closeCalls', targets: [2, 4, 7, 11, 16, 24] },
	{ id: 'jumps', text: 'Jump # times', scope: 'total', count: 'jumps', targets: [25, 70, 150, 300, 600, 1200] },
	{ id: 'triple', text: 'Stay at x3 for # seconds in one run', scope: 'run', count: 'tripleSeconds', targets: [4, 9, 16, 25, 40, 60] },
	{ id: 'corners', text: 'Take # corners in the Temple', scope: 'total', count: 'corners', targets: [3, 10, 25, 50, 100, 200] },
	{ id: 'rails', text: 'Ride rails for # m on the Ring', scope: 'total', count: 'railMeters', targets: [80, 250, 600, 1200, 2500, 5000] },
	{ id: 'score', text: 'Score # in one run', scope: 'run', count: 'score', targets: [1200, 3000, 6000, 10000, 16000, 25000] },
	{ id: 'powers', text: 'Use # power-ups', scope: 'total', count: 'powers', targets: [3, 10, 25, 50, 100, 200] },
	{ id: 'smashes', text: 'Smash # things with a surge or shield', scope: 'total', count: 'smashes', targets: [5, 20, 50, 100, 200, 400] },
	{ id: 'flips', text: 'Flip gravity # times in the Temple', scope: 'total', count: 'flips', targets: [4, 12, 30, 60, 120, 250] },
	{ id: 'slides', text: 'Slide # times', scope: 'total', count: 'slides', targets: [20, 60, 140, 280, 550, 1100] },
];

export const GOALS_AT_ONCE = 3;
const REWARDS = [40, 80, 140, 220, 320, 450];

export interface GoalState {
	id: string;
	level: number;
	/** What earlier runs already added. */
	progress: number;
}

export interface GoalsSave {
	active: GoalState[];
	/** How many goals were handed out. */
	given: number;
	done: number;
}

export interface GoalView {
	id: string;
	text: string;
	now: number;
	target: number;
	reward: number;
	isDone: boolean;
}

export const freshGoals = (): GoalsSave => refill({ active: [], given: 0, done: 0 });

const planOf = (goal: GoalState) => GOALS.find((plan) => plan.id === goal.id) ?? GOALS[0];

/** A goal as the player sees it, with the numbers of a run that is still going. */
export function viewGoal(goal: GoalState, stats?: RunStats): GoalView {
	const plan = planOf(goal);
	const target = plan.targets[Math.min(goal.level, plan.targets.length - 1)];
	const now = Math.floor(Math.min(target, progressWith(goal, stats)));
	return { id: goal.id, text: plan.text.replace('#', target.toLocaleString('en')), now, target, reward: REWARDS[Math.min(goal.level, REWARDS.length - 1)], isDone: now >= target };
}

function progressWith(goal: GoalState, stats?: RunStats): number {
	if (!stats) return goal.progress;
	const { scope, count } = planOf(goal);
	return scope === 'run' ? Math.max(goal.progress, stats[count]) : goal.progress + stats[count];
}

/** Closes a run: pays the finished goals and hands out new ones. */
export function settleGoals(goals: GoalsSave, stats: RunStats) {
	const views = goals.active.map((goal) => viewGoal(goal, stats));
	const finished = views.filter((view) => view.isDone);
	const kept = goals.active
		.filter((_, index) => !views[index].isDone)
		.map((goal) => ({ ...goal, progress: progressWith(goal, stats) }));
	return {
		views,
		reward: finished.reduce((sum, view) => sum + view.reward, 0),
		goals: refill({ active: kept, given: goals.given, done: goals.done + finished.length }),
	};
}

function refill(goals: GoalsSave): GoalsSave {
	const active = [...goals.active];
	let { given } = goals;
	while (active.length < GOALS_AT_ONCE) {
		const plan = GOALS[given % GOALS.length];
		const level = Math.floor(given / GOALS.length);
		given += 1;
		if (!active.some((goal) => goal.id === plan.id)) active.push({ id: plan.id, level, progress: 0 });
	}
	return { ...goals, active, given };
}
