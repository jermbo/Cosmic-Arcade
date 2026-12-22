import { MANAGER_LIST, PRODUCTS, UPGRADES, WORKERS, type ManagerId, type ProductId, type WorkerId } from '#catalog';
import { TAP } from '#config/progression/pace.ts';
import { featurePrice, hirePrice, milestoneMult, nextMilestone } from './prices.ts';
import { rates } from './rates.ts';
import type { Actor, GameEvent, GameState } from './types.ts';
import { upgradeShows } from './upgrades.ts';

// Each action of the player. An action that cannot happen changes nothing and makes no event.

export function tapKey(game: GameState): GameEvent[] {
	const amount = rates(game).tap;
	game.code += amount;
	game.stats.codeWritten += amount;
	game.stats.taps += 1;
	game.flow = Math.min(1, game.flow + 1 / TAP.flowTaps);
	return [{ type: 'tapped', amount, by: 'you' }];
}

export function hire(game: GameState, id: WorkerId, amount: number, by: Actor = 'you'): GameEvent[] {
	const worker = WORKERS.find((candidate) => candidate.id === id)!;
	const owned = game.workers[id];
	const price = hirePrice(worker, owned, amount);
	if (game.round < worker.unlockRound || amount < 1 || game.money < price) return [];
	game.money -= price;
	game.workers[id] = owned + amount;
	const events: GameEvent[] = [{ type: 'hired', worker: id, count: game.workers[id], by }];
	if (milestoneMult(game.workers[id]) > milestoneMult(owned)) {
		events.push({ type: 'workerMilestone', worker: id, count: nextMilestone(owned)! });
	}
	return events;
}

export function launch(game: GameState, id: ProductId): GameEvent[] {
	const product = PRODUCTS.find((candidate) => candidate.id === id)!;
	const live = game.products[id];
	if (live.level > 0 || game.round < product.unlockRound || game.code < product.launchCode) return [];
	game.code -= product.launchCode;
	live.level = 1;
	live.timer = 0;
	game.stats.features += 1;
	return [{ type: 'launched', product: id }];
}

export function ship(game: GameState, id: ProductId, amount: number, by: Actor = 'you'): GameEvent[] {
	const product = PRODUCTS.find((candidate) => candidate.id === id)!;
	const live = game.products[id];
	if (live.level === 0 || amount < 1) return [];
	const price = featurePrice(product, live.level, amount);
	if (game.code < price) return [];
	const before = live.level;
	game.code -= price;
	live.level += amount;
	game.stats.features += amount;
	const events: GameEvent[] = [{ type: 'shipped', product: id, level: live.level, by }];
	if (milestoneMult(live.level) > milestoneMult(before)) {
		events.push({ type: 'productMilestone', product: id, level: nextMilestone(before)! });
	}
	return events;
}

export function buyUpgrade(game: GameState, id: string): GameEvent[] {
	const upgrade = UPGRADES.find((candidate) => candidate.id === id);
	if (!upgrade || !upgradeShows(game, upgrade) || game.money < upgrade.cost) return [];
	game.money -= upgrade.cost;
	game.upgrades.push(id);
	return [{ type: 'bought', upgrade: id }];
}

export function hireManager(game: GameState, id: ManagerId): GameEvent[] {
	const manager = MANAGER_LIST.find((candidate) => candidate.id === id)!;
	if (id in game.managers || game.round < manager.unlockRound || game.money < manager.cost) return [];
	game.money -= manager.cost;
	game.managers[id] = true;
	return [{ type: 'managerHired', manager: id }];
}

export function toggleManager(game: GameState, id: ManagerId): void {
	if (id in game.managers) game.managers[id] = !game.managers[id];
}
