import { MANAGER_LIST, PRODUCTS } from '#catalog';
import type { GameState } from './types.ts';

// What the player can do now, for the marks on the taskbar.

export function canHireAManager(game: GameState): boolean {
	return MANAGER_LIST.some((m) => game.round >= m.unlockRound && !(m.id in game.managers) && game.money >= m.cost);
}

export function canLaunchAProduct(game: GameState): boolean {
	return PRODUCTS.some((p) => game.round >= p.unlockRound && game.products[p.id].level === 0 && game.code >= p.launchCode);
}
