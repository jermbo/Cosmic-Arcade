import { PRODUCTS } from '#catalog';
import { TAP } from '#config/progression/pace.ts';
import { ageBugs, spawnBug } from './bugs.ts';
import { runConflicts } from './conflicts.ts';
import { jobRules } from './jobs.ts';
import { rates, type Rates } from './rates.ts';
import { runTeam } from './team.ts';
import type { GameEvent, GameState } from './types.ts';

/** Moves a company forward while the player watches. `seconds` is small, at most 0.25. */
export function tick(game: GameState, seconds: number): GameEvent[] {
	const now = rates(game);
	game.elapsed += seconds;
	runTimers(game, seconds);
	return [
		...earn(game, seconds, now, 1),
		...runBugs(game, seconds, now),
		...runTeam(game, seconds, now),
		...runConflicts(game, seconds),
	];
}

/** Money and code for a stretch of time, at a part of the normal rate. */
export function earn(game: GameState, seconds: number, now: Rates, part: number): GameEvent[] {
	const events: GameEvent[] = [];
	const written = now.code * seconds * part;
	game.code += written;
	game.stats.codeWritten += written;

	let paid = 0;
	for (const product of PRODUCTS) {
		const live = game.products[product.id];
		if (live.level === 0) continue;
		const share = now.productIncome[product.id] * (1 - now.bugPenalty) * part;
		const every = jobRules(product.job).payEverySeconds?.(product.job);
		if (every === undefined) {
			paid += share * seconds;
			continue;
		}
		live.timer += seconds;
		const due = Math.floor(live.timer / every);
		if (due < 1) continue;
		live.timer -= due * every;
		const invoice = share * due * every;
		paid += invoice;
		events.push({ type: 'invoiced', product: product.id, amount: invoice });
	}
	game.money += paid;
	game.earned += paid;
	return events;
}

export function runBugs(game: GameState, seconds: number, now: Rates): GameEvent[] {
	const events = ageBugs(game, seconds);
	if (now.bugInterval === Infinity) return events;
	// A calmer company waits less than the old countdown said.
	game.nextBugIn = Math.min(game.nextBugIn, now.bugInterval) - seconds;
	if (game.nextBugIn <= 0) {
		game.nextBugIn = now.bugInterval;
		events.push(...spawnBug(game));
	}
	return events;
}

export function runTimers(game: GameState, seconds: number): void {
	for (const buff of game.buffs) buff.seconds -= seconds;
	if (game.buffs.some((buff) => buff.seconds <= 0)) game.buffs = game.buffs.filter((buff) => buff.seconds > 0);
	game.combo.timeLeft = Math.max(0, game.combo.timeLeft - seconds);
	game.flow = Math.max(0, game.flow - TAP.flowDecay * seconds);
}
