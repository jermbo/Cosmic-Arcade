import { CONFLICT_LIST, CONFLICT_START_ROUND, type ConflictDef } from '#catalog';
import { CONFLICTS } from '#config/progression/pace.ts';
import { spawnBug } from './bugs.ts';
import { pickOne, randomBetween } from './random.ts';
import { rates } from './rates.ts';
import type { GameEvent, GameState } from './types.ts';

export function conflictById(id: string): ConflictDef | undefined {
	return CONFLICT_LIST.find((conflict) => conflict.id === id);
}

export function possibleConflicts(game: GameState): ConflictDef[] {
	return CONFLICT_LIST.filter(
		(conflict) => conflict.round <= game.round && (conflict.needs ?? []).every((worker) => game.workers[worker] > 0),
	);
}

export function runConflicts(game: GameState, seconds: number): GameEvent[] {
	if (game.round < CONFLICT_START_ROUND) return [];
	if (game.conflict) {
		game.conflict.timeLeft -= seconds;
		return game.conflict.timeLeft > 0 ? [] : closeConflict(game, 'none');
	}
	game.nextConflictIn -= seconds;
	if (game.nextConflictIn > 0) return [];
	const possible = possibleConflicts(game);
	if (possible.length === 0) return [];
	const fresh = possible.filter((conflict) => !game.recentConflicts.includes(conflict.id));
	const chosen = pickOne(game, fresh.length > 0 ? fresh : possible);
	game.conflict = { id: chosen.id, timeLeft: CONFLICTS.patience };
	game.recentConflicts = [...game.recentConflicts, chosen.id].slice(-CONFLICTS.noRepeat);
	return [{ type: 'conflictStarted', id: chosen.id }];
}

export function settleConflict(game: GameState, side: 'mine' | 'theirs'): GameEvent[] {
	if (!game.conflict) return [];
	const conflict = conflictById(game.conflict.id);
	if (!conflict) return closeConflict(game, 'none');
	const choice = conflict[side];
	const events: GameEvent[] = [];
	if (choice.buff) game.buffs.push({ ...choice.buff });
	if (choice.cashSeconds) {
		const cash = rates(game).grossIncome * choice.cashSeconds;
		game.money += cash;
		game.earned += cash;
	}
	if (choice.codeSeconds) {
		const code = rates(game).code * choice.codeSeconds;
		game.code += code;
		game.stats.codeWritten += code;
	}
	if (choice.clearBugs) {
		game.stats.squashed += game.bugs.length;
		events.push(...game.bugs.map((bug): GameEvent => ({ type: 'bugSquashed', bug: { ...bug }, bounty: 0, combo: 0, by: 'team' })));
		game.bugs = [];
	}
	for (let i = 0; i < (choice.spawnBugs ?? 0); i++) events.push(...spawnBug(game, 'bug'));
	if (choice.goldBug) events.push(...spawnBug(game, 'gold'));
	game.stats.conflicts += 1;
	return [...events, ...closeConflict(game, side)];
}

function closeConflict(game: GameState, side: 'mine' | 'theirs' | 'none'): GameEvent[] {
	const id = game.conflict!.id;
	game.conflict = null;
	game.nextConflictIn = randomBetween(game, CONFLICTS.minGap, CONFLICTS.maxGap);
	return [{ type: 'conflictSettled', id, side }];
}
