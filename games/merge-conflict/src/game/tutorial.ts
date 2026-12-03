import { PRODUCTS, WORKERS } from '#catalog';
import type { GameState } from './types.ts';

export type AppId = 'code' | 'team' | 'products' | 'funding' | 'mail';

export interface TutorialStep {
	id: 'write' | 'launch' | 'hire' | 'ship' | 'fund';
	app: AppId;
	/** The `data-tutorial` name of the thing to point at. */
	target: string;
	/** True when the player did the thing. A step with no test waits for a button. */
	done?: (game: GameState) => boolean;
}

/** The first product and the first kind of worker are what the tutorial teaches with. */
const [product] = PRODUCTS;
const [worker] = WORKERS;

export const TUTORIAL: TutorialStep[] = [
	{ id: 'write', app: 'code', target: 'key', done: (game) => game.code >= product.launchCode || game.products[product.id].level > 0 },
	{ id: 'launch', app: 'products', target: `launch-${product.id}`, done: (game) => game.products[product.id].level > 0 },
	{ id: 'hire', app: 'team', target: `hire-${worker.id}`, done: (game) => game.workers[worker.id] > 0 },
	{ id: 'ship', app: 'products', target: `ship-${product.id}`, done: (game) => game.products[product.id].level > 1 },
	{ id: 'fund', app: 'funding', target: 'goals' },
];

/** Moves past each step that is done. A finished tutorial is -1. */
export function advanceTutorial(game: GameState): void {
	while (game.tutorial >= 0 && TUTORIAL[game.tutorial]?.done?.(game)) game.tutorial += 1;
	if (game.tutorial >= TUTORIAL.length) game.tutorial = -1;
}
