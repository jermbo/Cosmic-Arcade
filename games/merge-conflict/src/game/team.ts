import { PRODUCTS, WORKERS, type ProductDef } from '#catalog';
import { BUGS, MANAGERS } from '#config/progression/pace.ts';
import { hire, ship } from './actions.ts';
import { hitBug, teamTarget } from './bugs.ts';
import { jobRules } from './jobs.ts';
import { featurePrice, hirePrice, milestoneMult } from './prices.ts';
import { rates, type Rates } from './rates.ts';
import type { GameEvent, GameState } from './types.ts';

// The chores that testers and managers do by themselves.

export function runTeam(game: GameState, seconds: number, now: Rates): GameEvent[] {
	return [
		...runTesters(game, seconds, now),
		...runExterminator(game, seconds),
		...runFixers(game, seconds, now),
		...runTypist(game, seconds),
		...runShipper(game, seconds),
		...runRecruiter(game, seconds),
	];
}

/** The code that the shipping manager keeps for the next launch. */
export function launchReserve(game: GameState): { product: ProductDef; code: number } | null {
	const waiting = PRODUCTS.find((product) => game.round >= product.unlockRound && game.products[product.id].level === 0);
	return waiting ? { product: waiting, code: waiting.launchCode } : null;
}

/** How much a next feature is worth for each line of code. */
export function featureValue(game: GameState, product: ProductDef, now: Rates): number {
	const level = game.products[product.id].level;
	const perLevel = now.productIncome[product.id] / Math.max(1, level * milestoneMult(level));
	let gain = perLevel * ((level + 1) * milestoneMult(level + 1) - level * milestoneMult(level));
	gain += jobRules(product.job).featureWorth?.(product.job, { all: now.grossIncome, own: now.productIncome[product.id] }) ?? 0;
	return gain / featurePrice(product, level);
}

function runTesters(game: GameState, seconds: number, now: Rates): GameEvent[] {
	game.chores.test += now.testing * seconds;
	return squashChore(game, 'test', BUGS.autoBounty);
}

// Last, so developers only take what testers and the manager left.
function runFixers(game: GameState, seconds: number, now: Rates): GameEvent[] {
	game.chores.fix += now.fixing * seconds;
	return squashChore(game, 'fix', BUGS.fixBounty);
}

function runExterminator(game: GameState, seconds: number): GameEvent[] {
	if (!game.managers.exterminator) return [];
	game.chores.squash += seconds / MANAGERS.squashSeconds;
	return squashChore(game, 'squash', 1);
}

function squashChore(game: GameState, chore: 'test' | 'squash' | 'fix', part: number): GameEvent[] {
	const events: GameEvent[] = [];
	while (game.chores[chore] >= 1) {
		const target = teamTarget(game);
		if (!target) break;
		game.chores[chore] -= 1;
		events.push(...hitBug(game, target.id, 'team', part));
	}
	// Nobody saves up more than one swat for later.
	game.chores[chore] = Math.min(1, game.chores[chore]);
	return events;
}

function runTypist(game: GameState, seconds: number): GameEvent[] {
	if (!game.managers.typist) return [];
	game.chores.type += seconds * MANAGERS.typistTapsPerSecond;
	const taps = Math.floor(game.chores.type);
	if (taps < 1) return [];
	game.chores.type -= taps;
	// The manager does not build flow, so the manager types without it.
	const amount = rates({ ...game, flow: 0 }).tap * taps;
	game.code += amount;
	game.stats.codeWritten += amount;
	return [{ type: 'tapped', amount, by: 'team' }];
}

function runShipper(game: GameState, seconds: number): GameEvent[] {
	if (!game.managers.shipper) return [];
	game.chores.ship = Math.min(game.chores.ship + seconds * MANAGERS.shipsPerSecond, MANAGERS.shipsPerSecond * 20);
	const events: GameEvent[] = [];
	const keep = launchReserve(game)?.code ?? 0;
	let now = rates(game);
	while (game.chores.ship >= 1) {
		const spare = game.code - keep;
		const choices = PRODUCTS.filter((p) => game.products[p.id].level > 0 && featurePrice(p, game.products[p.id].level) <= spare);
		if (choices.length === 0) break;
		const best = choices.reduce((a, b) => (featureValue(game, b, now) > featureValue(game, a, now) ? b : a));
		game.chores.ship -= 1;
		events.push(...ship(game, best.id, 1, 'team'));
		now = rates(game);
	}
	return events;
}

function runRecruiter(game: GameState, seconds: number): GameEvent[] {
	if (!game.managers.recruiter) return [];
	game.chores.hire = Math.min(game.chores.hire + seconds / MANAGERS.hireSeconds, 20);
	const events: GameEvent[] = [];
	while (game.chores.hire >= 1) {
		const budget = game.money * MANAGERS.hireBudget;
		const choice = WORKERS.filter((w) => game.round >= w.unlockRound && hirePrice(w, game.workers[w.id]) <= budget)
			.sort((a, b) => hirePrice(b, game.workers[b.id]) - hirePrice(a, game.workers[a.id]))[0];
		if (!choice) break;
		game.chores.hire -= 1;
		events.push(...hire(game, choice.id, 1, 'team'));
	}
	return events;
}
