/** Everything the game keeps between visits, in one localStorage entry. */
import type { GameState, Level } from '../core/game.ts';
import { LEVELS } from '../core/game.ts';
import type { Placed } from '../core/rules.ts';
import { isComplete } from '../core/rules.ts';
import type { Earning, Looks } from './shop.ts';
import { DEFAULT_LOOKS, EARN, FREE_ITEMS } from './shop.ts';

export interface Settings {
	sound: number; // 0..1
	music: number; // 0..1
	/** 'auto' follows the device setting. */
	motion: 'auto' | 'reduced' | 'full';
	haptics: boolean;
	/** Shade the cells that a ripple of 0 proves empty. On by default. */
	clearWater: boolean;
	/** The cozy kit style: soft clay or bold ink. */
	style: 'soft' | 'bold';
}

/** The last picks: the level, and the fleet layout to start the next placement with. */
export interface Setup {
	level: Level;
	fleet: Placed[] | null;
}

export interface LevelStats {
	wins: number;
	losses: number;
	/** The fewest shots in a win, or null. */
	best: number | null;
}

export interface SaveData {
	v: 1;
	settings: Settings;
	coins: number;
	/** Shop item ids the player owns (free items are always owned). */
	owned: string[];
	looks: Looks;
	setup: Setup;
	/** The game in progress, if any. */
	game: GameState | null;
	stats: Record<Level, LevelStats>;
}

const KEY = 'bobble:v1';

export const defaultSettings = (): Settings => ({
	sound: 0.8,
	music: 0.35,
	motion: 'auto',
	haptics: true,
	clearWater: true,
	style: 'soft',
});

const blankStats = () => Object.fromEntries(LEVELS.map((l) => [l, { wins: 0, losses: 0, best: null }])) as Record<Level, LevelStats>;

export const freshSave = (): SaveData => ({
	v: 1,
	settings: defaultSettings(),
	coins: 0,
	owned: [...FREE_ITEMS],
	looks: { ...DEFAULT_LOOKS },
	setup: { level: 'easy', fleet: null },
	game: null,
	stats: blankStats(),
});

/** Loads the save. A save of another version starts fresh (no migration). */
export function load(): SaveData {
	try {
		const raw = localStorage.getItem(KEY);
		if (!raw) return freshSave();
		const data = JSON.parse(raw) as SaveData;
		if (data.v !== 1) return freshSave();
		const base = freshSave();
		const fleet = data.setup?.fleet;
		return {
			...base,
			...data,
			settings: { ...base.settings, ...data.settings },
			looks: { ...base.looks, ...data.looks },
			setup: { ...base.setup, ...data.setup, fleet: fleet && isComplete(fleet) ? fleet : null },
			stats: { ...base.stats, ...data.stats },
			owned: [...new Set([...FREE_ITEMS, ...(data.owned ?? [])])],
		};
	} catch {
		return freshSave();
	}
}

let pending = 0;
export function store(data: SaveData) {
	clearTimeout(pending);
	pending = window.setTimeout(() => {
		try {
			localStorage.setItem(KEY, JSON.stringify(data));
		} catch {
			// Storage can be full or blocked (private mode). The game still plays.
		}
	}, 150);
}

/** What a finished game earns. */
export function earningsOf(g: GameState): Earning[] {
	const out: Earning[] = [];
	const sunk = g.seas.rival.sunk.length;
	if (sunk) out.push({ label: `Boats sunk ×${sunk}`, coins: sunk * EARN.sink });
	if (g.winner === 'you') {
		out.push({ label: `Win on ${LEVEL_NAME[g.level]}`, coins: EARN.win[g.level] });
		const sharp = EARN.sharp.find((s) => g.shots.you <= s.max);
		if (sharp) out.push({ label: sharp.label, coins: sharp.coins });
	}
	return out;
}

/** Ends the game: pays the Coins and counts the result. */
export function finishGame(data: SaveData, g: GameState) {
	const earned = earningsOf(g);
	const total = earned.reduce((s, e) => s + e.coins, 0);
	const s = data.stats[g.level];
	const won = g.winner === 'you';
	const best = won ? (s.best === null ? g.shots.you : Math.min(s.best, g.shots.you)) : s.best;
	const stats = { ...data.stats, [g.level]: { wins: s.wins + (won ? 1 : 0), losses: s.losses + (won ? 0 : 1), best } };
	const next: SaveData = { ...data, coins: data.coins + total, game: null, stats };
	return { data: next, earned, total, newBest: won && best === g.shots.you && s.best !== best };
}

/** Buys an item if the player can pay. Returns null when they can't. */
export function buy(data: SaveData, id: string, price: number): SaveData | null {
	if (data.owned.includes(id)) return data;
	if (data.coins < price) return null;
	return { ...data, coins: data.coins - price, owned: [...data.owned, id] };
}

export const LEVEL_NAME: Record<Level, string> = { easy: 'Easy', medium: 'Medium', hard: 'Hard' };
