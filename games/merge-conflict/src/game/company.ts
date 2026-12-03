import { PRODUCTS, WORKERS, type ProductId, type WorkerId } from '#catalog';
import { CONFLICTS } from '#config/progression/pace.ts';
import type { GameState, ProductState } from './types.ts';

/** Raise this when the shape of a company changes. An older save then starts fresh. */
export const SAVE_VERSION = 2;

export function newCompany(name: string, seed: number): GameState {
	return {
		version: SAVE_VERSION,
		company: name,
		ipos: 0,
		shares: 0,
		round: 0,
		money: 0,
		code: 0,
		earned: 0,
		elapsed: 0,
		workers: Object.fromEntries(WORKERS.map((w) => [w.id, 0])) as Record<WorkerId, number>,
		products: Object.fromEntries(PRODUCTS.map((p) => [p.id, { level: 0, timer: 0 }])) as Record<ProductId, ProductState>,
		upgrades: [],
		managers: {},
		chores: { ship: 0, hire: 0, squash: 0, test: 0, fix: 0, type: 0 },
		bugs: [],
		nextBugIn: 6,
		nextBugId: 1,
		combo: { count: 0, timeLeft: 0 },
		flow: 0,
		conflict: null,
		nextConflictIn: CONFLICTS.firstDelay,
		recentConflicts: [],
		buffs: [],
		seed: seed >>> 0,
		stats: { taps: 0, squashed: 0, bestCombo: 0, conflicts: 0, features: 0, codeWritten: 0 },
		seen: [],
		inbox: [],
		tutorial: 0,
	};
}

export function teamSize(game: GameState): number {
	return Object.values(game.workers).reduce((sum, count) => sum + count, 0);
}

export function liveProducts(game: GameState): number {
	return Object.values(game.products).filter((product) => product.level > 0).length;
}

export function totalFeatures(game: GameState): number {
	return Object.values(game.products).reduce((sum, product) => sum + product.level, 0);
}
