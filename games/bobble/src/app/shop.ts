/**
 * The shop and the Coins: every item, every price and every reward lives here as data.
 * Add an item: add it to CATALOG. Themes come from the cozy kit (games/cozy-kit/themes.js).
 * A paint set also needs an entry in PAINTS.
 */
import { FREE_THEMES, THEMES } from '@arcade/cozy-kit/themes.js';
import type { Level } from '../core/game.ts';

export type Kind = 'theme' | 'paint';

export interface Item {
	id: string;
	kind: Kind;
	name: string;
	blurb: string;
	price: number;
	/** Themes only: light or dark. */
	tone?: 'light' | 'dark';
}

/** Theme prices. Tune here. The kit's FREE_THEMES (Oat and Plum) are always free. */
const THEME_PRICE: Record<string, number> = { sage: 60, blossom: 60, sky: 60, tide: 90, hearth: 90 };

export const CATALOG: Item[] = [
	// Themes are the cozy kit's, shared with the other cozy games. Prices are Bobble's.
	...THEMES.map((t): Item => ({ id: t.id, kind: 'theme', name: t.name, blurb: t.blurb, price: FREE_THEMES.includes(t.id) ? 0 : (THEME_PRICE[t.id] ?? 60), tone: t.tone })),

	{ id: 'harbor', kind: 'paint', name: 'Harbor', blurb: 'Bright toy colors, one for each boat.', price: 0 },
	{ id: 'lighthouse', kind: 'paint', name: 'Lighthouse', blurb: 'White hulls with red stripes.', price: 50 },
	{ id: 'tidepool', kind: 'paint', name: 'Tidepool', blurb: 'Soft coral, sea glass and sand.', price: 70 },
	{ id: 'driftwood', kind: 'paint', name: 'Driftwood', blurb: 'Warm wood with a blue stripe.', price: 90 },
	{ id: 'lantern', kind: 'paint', name: 'Lantern', blurb: 'Evening blue with gold trim.', price: 120 },
];

/**
 * The colors of a paint set. hull: one per boat, in FLEET order (Ferry, Trawler,
 * Sailboat, Tug, Dinghy). A CSS color or a kit token, so Harbor follows the theme.
 */
export interface Paint {
	hull: string[];
	trim: string;
	deck: string;
	cabin: string;
}

export const PAINTS: Record<string, Paint> = {
	harbor: { hull: ['var(--c0)', 'var(--c1)', 'var(--c2)', 'var(--c3)', 'var(--c4)'], trim: '#fffaf0', deck: '#f4e7cf', cabin: '#fffaf0' },
	lighthouse: { hull: ['#fbf7f0', '#fbf7f0', '#fbf7f0', '#fbf7f0', '#fbf7f0'], trim: '#e5484d', deck: '#eadbc0', cabin: '#e5484d' },
	tidepool: { hull: ['#f6a6a0', '#8fd3ca', '#ffd27e', '#b4e09f', '#c6b2f2'], trim: '#ffffff', deck: '#fff4e2', cabin: '#ffffff' },
	driftwood: { hull: ['#b5835a', '#a3754e', '#c49369', '#94684a', '#d1a77c'], trim: '#7fa6cf', deck: '#ecd6b2', cabin: '#f5ecdb' },
	lantern: { hull: ['#4f66a3', '#566fae', '#4a5f98', '#5c74b2', '#51689f'], trim: '#f4c452', deck: '#e3cfa2', cabin: '#fbf1d8' },
};

export const paintOf = (id: string) => PAINTS[id] ?? PAINTS.harbor;

export const itemById = (id: string) => CATALOG.find((i) => i.id === id);

/** What a game earns. Tune here. */
export const EARN = {
	win: { easy: 10, medium: 20, hard: 40 } as Record<Level, number>,
	/** Each rival boat the player sinks, win or lose. */
	sink: 2,
	/** Extra for a win in few shots. The first match wins. */
	sharp: [
		{ max: 35, coins: 10, label: 'Sharp aim (35 shots or fewer)' },
		{ max: 45, coins: 5, label: 'Good aim (45 shots or fewer)' },
	],
};

export interface Earning {
	label: string;
	coins: number;
}

export interface Looks {
	theme: string;
	paint: string;
}

export const LOOK_KEY: Record<Kind, keyof Looks> = { theme: 'theme', paint: 'paint' };

export const DEFAULT_LOOKS: Looks = { theme: 'oat', paint: 'harbor' };
export const FREE_ITEMS = CATALOG.filter((i) => i.price === 0).map((i) => i.id);
