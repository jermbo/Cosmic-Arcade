import { AWAY } from '#config/progression/pace.ts';
import { teamSize } from './company.ts';
import { awayLimit, rates } from './rates.ts';
import { runTeam } from './team.ts';
import { earn, runBugs, runTimers } from './tick.ts';
import type { GameEvent, GameState } from './types.ts';

/** What happened while the player was away. */
export interface AwayReport {
	seconds: number;
	countedSeconds: number;
	/** The most away time that counted for this company. */
	limit: number;
	efficiency: number;
	money: number;
	code: number;
	squashed: number;
	shipped: number;
	hired: number;
	waiting: number;
}

/** The most steps for one catch-up, so that a long night loads at once. */
const MAX_STEPS = 1500;

export function catchUp(game: GameState, seconds: number): { report: AwayReport; events: GameEvent[] } {
	const limit = awayLimit(game.ipos);
	const counted = Math.min(Math.max(0, seconds), limit);
	const start = { earned: game.earned, code: game.stats.codeWritten, squashed: game.stats.squashed, features: game.stats.features, people: teamSize(game) };
	const efficiency = rates(game).awayEfficiency;
	const step = Math.max(1, counted / MAX_STEPS);
	const events: GameEvent[] = [];

	// A conflict does not wait for a person who is not there.
	game.conflict = null;

	for (let left = counted; left > 0; left -= step) {
		const slice = Math.min(step, left);
		const now = rates(game);
		game.elapsed += slice;
		runTimers(game, slice);
		events.push(...earn(game, slice, now, efficiency));
		events.push(...runBugs(game, slice, now));
		events.push(...runTeam(game, slice, now));
		game.bugs = game.bugs.filter((bug) => bug.kind !== 'gold').slice(0, AWAY.maxBugs);
	}

	return {
		events,
		report: {
			seconds,
			countedSeconds: counted,
			limit,
			efficiency,
			money: game.earned - start.earned,
			code: game.stats.codeWritten - start.code,
			squashed: game.stats.squashed - start.squashed,
			shipped: game.stats.features - start.features,
			hired: teamSize(game) - start.people,
			waiting: game.bugs.length,
		},
	};
}
