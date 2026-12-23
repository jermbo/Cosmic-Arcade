/**
 * The shop and the Coins: every item, every price and every reward, as data.
 * Themes come from the cozy kit. Tile colors come from tiles.ts.
 */
import { FREE_THEMES, THEMES } from '@arcade/cozy-kit/themes.js';
import type { Game } from '../core/types.ts';
import { TILE_SETS } from './tiles.ts';

export type Kind = 'theme' | 'tiles';

export interface Item {
	id: string;
	kind: Kind;
	name: string;
	blurb: string;
	price: number;
	/** Themes only. */
	tone?: 'light' | 'dark';
}

/** Theme prices. The kit's FREE_THEMES (Oat and Plum) are always free. */
const THEME_PRICE: Record<string, number> = { sage: 60, blossom: 60, sky: 60, tide: 90, hearth: 90 };

export const CATALOG: Item[] = [
	...THEMES.map((t): Item => ({ id: t.id, kind: 'theme', name: t.name, blurb: t.blurb, price: FREE_THEMES.includes(t.id) ? 0 : (THEME_PRICE[t.id] ?? 60), tone: t.tone })),
	...TILE_SETS.map((s): Item => ({ id: s.id, kind: 'tiles', name: s.name, blurb: s.blurb, price: s.price })),
];

/** The item in use, for each kind. */
export type Looks = Record<Kind, string>;

export const DEFAULT_LOOKS: Looks = { theme: 'oat', tiles: 'clay' };
export const FREE_ITEMS = CATALOG.filter((i) => i.price === 0).map((i) => i.id);

/** Coins for the biggest tile of a game. The first row that fits is used. */
export const TOP_TILE_COINS = [
	{ atLeast: 8192, coins: 160 },
	{ atLeast: 4096, coins: 100 },
	{ atLeast: 2048, coins: 60 },
	{ atLeast: 1024, coins: 35 },
	{ atLeast: 512, coins: 20 },
	{ atLeast: 256, coins: 10 },
	{ atLeast: 128, coins: 5 },
];

export interface Earning {
	label: string;
	coins: number;
}

/** What a finished game earns. */
export function earningsOf(game: Game): Earning[] {
	const out: Earning[] = [];
	const row = TOP_TILE_COINS.find((r) => game.top >= r.atLeast);
	if (row) out.push({ label: `Made a ${game.top}`, coins: row.coins });
	if (game.orders?.coins) out.push({ label: `Orders sent ×${game.orders.filled}`, coins: game.orders.coins });
	return out;
}
