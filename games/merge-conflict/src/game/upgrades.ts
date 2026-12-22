import { UPGRADES, type ProductId, type UpgradeDef, type UpgradeEffect, type WorkerId } from '#catalog';
import { AWAY, TAP } from '#config/progression/pace.ts';
import type { GameState } from './types.ts';

// Which upgrades show, and what the bought ones add up to.

export interface UpgradeTotals {
	workerMult: Partial<Record<WorkerId, number>>;
	productMult: Partial<Record<ProductId, number>>;
	tap: number;
	tapShare: number;
	bounty: number;
	bugRate: number;
	code: number;
	income: number;
	away: number;
}

type EffectOf<Kind extends UpgradeEffect['kind']> = Extract<UpgradeEffect, { kind: Kind }>;

/** What each kind of effect does to the totals. A new kind needs its shape in config/shapes.ts and an entry here. */
const APPLY: { [Kind in UpgradeEffect['kind']]: (totals: UpgradeTotals, effect: EffectOf<Kind>) => void } = {
	worker: (totals, effect) => {
		totals.workerMult[effect.worker] = (totals.workerMult[effect.worker] ?? 1) * effect.mult;
	},
	product: (totals, effect) => {
		totals.productMult[effect.product] = (totals.productMult[effect.product] ?? 1) * effect.mult;
	},
	tap: (totals, effect) => {
		totals.tap *= effect.mult;
	},
	tapShare: (totals, effect) => {
		totals.tapShare += effect.add;
	},
	bounty: (totals, effect) => {
		totals.bounty *= effect.mult;
	},
	bugRate: (totals, effect) => {
		totals.bugRate *= effect.mult;
	},
	allCode: (totals, effect) => {
		totals.code *= effect.mult;
	},
	allIncome: (totals, effect) => {
		totals.income *= effect.mult;
	},
	away: (totals, effect) => {
		totals.away = Math.max(totals.away, effect.efficiency);
	},
};

export function upgradeTotals(game: GameState): UpgradeTotals {
	const totals: UpgradeTotals = {
		workerMult: {},
		productMult: {},
		tap: 1,
		tapShare: TAP.teamShare,
		bounty: 1,
		bugRate: 1,
		code: 1,
		income: 1,
		away: AWAY.efficiency,
	};
	for (const { id, effect } of UPGRADES) {
		if (!game.upgrades.includes(id)) continue;
		// Each entry takes its own kind of effect, and the key is that kind.
		(APPLY[effect.kind] as (totals: UpgradeTotals, effect: UpgradeEffect) => void)(totals, effect);
	}
	return totals;
}

export function upgradeShows(game: GameState, upgrade: UpgradeDef): boolean {
	const { round, worker, product, squashed, taps } = upgrade.needs;
	if (game.upgrades.includes(upgrade.id)) return false;
	if (round !== undefined && game.round < round) return false;
	if (worker && game.workers[worker[0]] < worker[1]) return false;
	if (product && game.products[product[0]].level < product[1]) return false;
	if (squashed !== undefined && game.stats.squashed < squashed) return false;
	if (taps !== undefined && game.stats.taps < taps) return false;
	return true;
}

/** The upgrades that belong to no single worker or product, cheapest first. */
export function generalUpgrades(game: GameState): UpgradeDef[] {
	return UPGRADES.filter((u) => u.effect.kind !== 'worker' && u.effect.kind !== 'product' && upgradeShows(game, u)).sort((a, b) => a.cost - b.cost);
}

export function workerUpgrade(game: GameState, id: WorkerId): UpgradeDef | undefined {
	return UPGRADES.find((u) => u.effect.kind === 'worker' && u.effect.worker === id && upgradeShows(game, u));
}

export function productUpgrade(game: GameState, id: ProductId): UpgradeDef | undefined {
	return UPGRADES.find((u) => u.effect.kind === 'product' && u.effect.product === id && upgradeShows(game, u));
}
