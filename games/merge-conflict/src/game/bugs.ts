import { BUG_KINDS, type BugKind, type BugKindId } from '#catalog';
import { BUGS } from '#config/progression/pace.ts';
import { random, randomBetween } from './random.ts';
import { rates } from './rates.ts';
import type { Actor, Bug, GameEvent, GameState } from './types.ts';

export function bugKind(id: BugKindId): BugKind {
	return BUG_KINDS.find((kind) => kind.id === id)!;
}

/** Adds a bug when there is room. With no kind, the weights pick one. */
export function spawnBug(game: GameState, kind?: BugKindId): GameEvent[] {
	if (game.bugs.length >= BUGS.maxAlive) return [];
	const chosen = bugKind(kind ?? weightedKind(game));
	const bug: Bug = {
		id: game.nextBugId++,
		kind: chosen.id,
		hitsLeft: chosen.hits,
		x: randomBetween(game, 0.06, 0.94),
		y: randomBetween(game, 0.12, 0.9),
		age: 0,
	};
	game.bugs.push(bug);
	return [{ type: 'bugSpawned', bug: { ...bug } }];
}

export function bounty(game: GameState, kind: BugKindId): number {
	const now = rates(game);
	const { bountySeconds, minBounty } = bugKind(kind);
	return Math.max(minBounty * now.prestige, now.grossIncome * bountySeconds) * now.bountyMult;
}

export function comboMult(count: number): number {
	return Math.min(BUGS.comboMax, 1 + Math.max(0, count - 1) * BUGS.comboStep);
}

/** One hit on one bug. The last hit squashes it and pays. */
export function hitBug(game: GameState, id: number, by: Actor, part = 1): GameEvent[] {
	const bug = game.bugs.find((candidate) => candidate.id === id);
	if (!bug) return [];
	bug.hitsLeft -= 1;
	if (bug.hitsLeft > 0) return [{ type: 'bugHit', bug: { ...bug } }];

	let combo = 0;
	if (by === 'you') {
		combo = game.combo.timeLeft > 0 ? game.combo.count + 1 : 1;
		game.combo = { count: combo, timeLeft: BUGS.comboSeconds };
		game.stats.bestCombo = Math.max(game.stats.bestCombo, combo);
	}
	const paid = bounty(game, bug.kind) * (by === 'you' ? comboMult(combo) : part);
	game.money += paid;
	game.earned += paid;
	game.stats.squashed += 1;
	game.bugs.splice(game.bugs.indexOf(bug), 1);
	return [{ type: 'bugSquashed', bug: { ...bug }, bounty: paid, combo, by }];
}

/** The oldest bug that the team may take, if any. Gold bugs are left for the player. */
export function teamTarget(game: GameState): Bug | undefined {
	return game.bugs.find((bug) => bug.kind !== 'gold' && bug.age >= BUGS.autoDelaySeconds);
}

export function ageBugs(game: GameState, seconds: number): GameEvent[] {
	const events: GameEvent[] = [];
	for (const bug of [...game.bugs]) {
		bug.age += seconds;
		const flees = bugKind(bug.kind).fleesAfter;
		if (flees !== undefined && bug.age >= flees) {
			game.bugs.splice(game.bugs.indexOf(bug), 1);
			events.push({ type: 'bugFled', bug: { ...bug } });
		}
	}
	return events;
}

function weightedKind(game: GameState): BugKindId {
	const total = BUG_KINDS.reduce((sum, kind) => sum + kind.weight, 0);
	let left = random(game) * total;
	for (const kind of BUG_KINDS) {
		left -= kind.weight;
		if (left <= 0) return kind.id;
	}
	return 'bug';
}
