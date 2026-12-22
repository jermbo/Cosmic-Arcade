import { ROUNDS, type Goal, type RoundDef } from '#catalog';
import { IPO } from '#config/progression/pace.ts';
import { liveProducts, teamSize, totalFeatures } from './company.ts';
import type { GameEvent, GameState } from './types.ts';

export interface GoalProgress {
	goal: Goal;
	current: number;
	target: number;
	done: boolean;
	/** From 0 to 1. */
	part: number;
}

/** The round that the player works toward, or null after the last one. */
export function nextRound(game: GameState): RoundDef | null {
	return ROUNDS[game.round + 1] ?? null;
}

export function isIpoNext(game: GameState): boolean {
	return game.round + 1 === ROUNDS.length - 1;
}

export function goalProgress(game: GameState, goal: Goal): GoalProgress {
	const [current, target] = measure(game, goal);
	const part = Math.min(1, current / target);
	return { goal, current: Math.min(current, target), target, done: current >= target, part };
}

export function roundGoals(game: GameState): GoalProgress[] {
	return (nextRound(game)?.goals ?? []).map((goal) => goalProgress(game, goal));
}

/** The part of the next round that is done, from 0 to 1. */
export function roundPart(game: GameState): number {
	const goals = roundGoals(game);
	return goals.length === 0 ? 1 : goals.reduce((sum, goal) => sum + goal.part, 0) / goals.length;
}

export function canRaise(game: GameState): boolean {
	return nextRound(game) !== null && roundGoals(game).every((goal) => goal.done);
}

/** The money that the next round brings. */
export function roundCash(game: GameState): number {
	return (nextRound(game)?.cash ?? 0) * IPO.goalGrowth ** game.ipos;
}

/** Claims a funding round. The IPO has its own rule in ipo.ts. */
export function raiseRound(game: GameState): GameEvent[] {
	if (isIpoNext(game) || !canRaise(game)) return [];
	const cash = roundCash(game);
	game.round += 1;
	game.money += cash;
	return [{ type: 'raised', round: game.round, cash }];
}

function measure(game: GameState, goal: Goal): [number, number] {
	switch (goal.kind) {
		case 'earned':
			return [game.earned, goal.amount * IPO.goalGrowth ** game.ipos];
		case 'team':
			return [teamSize(game), goal.count];
		case 'feature':
			return [game.products[goal.product].level, goal.level];
		case 'products':
			return [liveProducts(game), goal.count];
		case 'squashed':
			return [game.stats.squashed, goal.count];
		case 'features':
			return [totalFeatures(game), goal.count];
	}
}
