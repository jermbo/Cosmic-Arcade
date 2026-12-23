/** Everything the game keeps between visits, in one localStorage entry. */
import { onSleep } from '@arcade/app-life';
import { MODE_IDS } from '../core/modes.ts';
import type { Game, ModeId } from '../core/types.ts';
import type { Looks } from './shop.ts';
import { DEFAULT_LOOKS, FREE_ITEMS, earningsOf } from './shop.ts';

export interface Settings {
	sound: number; // 0..1
	music: number; // 0..1
	/** 'auto' follows the device setting. */
	motion: 'auto' | 'reduced' | 'full';
	haptics: boolean;
	/** The cozy kit style: soft clay or bold ink. */
	style: 'soft' | 'bold';
}

export interface Best {
	score: number;
	/** The biggest tile. */
	top: number;
}

export interface SaveData {
	v: 1;
	settings: Settings;
	coins: number;
	/** Shop item ids the player owns (free items are always owned). */
	owned: string[];
	looks: Looks;
	/** One game in progress for each mode, so you can switch modes and come back. */
	games: Partial<Record<ModeId, Game>>;
	best: Record<ModeId, Best>;
}

const KEY = 'twentyfortyeight:v1';

const defaultSettings = (): Settings => ({ sound: 0.8, music: 0.35, motion: 'auto', haptics: true, style: 'soft' });

export const freshSave = (): SaveData => ({
	v: 1,
	settings: defaultSettings(),
	coins: 0,
	owned: [...FREE_ITEMS],
	looks: { ...DEFAULT_LOOKS },
	games: {},
	best: Object.fromEntries(MODE_IDS.map((id) => [id, { score: 0, top: 0 }])) as Record<ModeId, Best>,
});

/** Loads the save. A save of another version starts fresh (no migration). */
export function load(): SaveData {
	const base = freshSave();
	try {
		const data = JSON.parse(localStorage.getItem(KEY) ?? 'null') as SaveData | null;
		if (data?.v !== 1) return base;
		return {
			...base,
			...data,
			settings: { ...base.settings, ...data.settings },
			looks: { ...base.looks, ...data.looks },
			best: { ...base.best, ...data.best },
			owned: [...new Set([...FREE_ITEMS, ...(data.owned ?? [])])],
		};
	} catch {
		return base;
	}
}

let pending = 0;
let unsaved: SaveData | null = null;

/** Writes the waiting save, if there is one. */
function write() {
	clearTimeout(pending);
	pending = 0;
	const data = unsaved;
	unsaved = null;
	if (!data) return;
	try {
		localStorage.setItem(KEY, JSON.stringify(data));
	} catch {
		// Storage can be full or blocked (private mode). The game still plays.
	}
}

/** Saves a moment later, so quick moves write once. */
export function store(data: SaveData) {
	unsaved = data;
	clearTimeout(pending);
	pending = window.setTimeout(write, 200);
}

// The phone can close a backgrounded app before the timer runs, so write at once.
onSleep(write);

/** Ends a game: pays the Coins, keeps the best score and clears the saved board. */
export function finishGame(data: SaveData, game: Game): SaveData {
	const paid = earningsOf(game).reduce((sum, e) => sum + e.coins, 0);
	const old = data.best[game.mode];
	const best = { score: Math.max(old.score, game.score), top: Math.max(old.top, game.top) };
	const games = { ...data.games };
	delete games[game.mode];
	return { ...data, coins: data.coins + paid, games, best: { ...data.best, [game.mode]: best } };
}

/** Buys an item and puts it to use. Gives null when the player can't pay. */
export function buy(data: SaveData, id: string, price: number): SaveData | null {
	if (data.coins < price) return null;
	return { ...data, coins: data.coins - price, owned: [...data.owned, id] };
}
