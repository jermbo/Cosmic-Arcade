/** Everything the game keeps between visits, in one localStorage entry. */
import { onSleep } from '@arcade/app-life';
import { FREE_THEMES } from '@arcade/cozy-kit/themes.js';
import type { Game, Mode } from '../core/game.ts';
import { MODES } from '../core/game.ts';
import { COINS } from '../core/tuning.ts';
import type { Board } from '../core/types.ts';
import { STONES } from '../core/types.ts';

export interface Settings {
	sound: number; // 0..1
	music: number; // 0..1
	/** 'auto' follows the device setting. */
	motion: 'auto' | 'reduced' | 'full';
	haptics: boolean;
	/** A move wiggles after a quiet spell. */
	hints: boolean;
	/** The cozy kit style: soft clay or bold ink. */
	style: 'soft' | 'bold';
	theme: string;
}

export interface SaveData {
	v: 1;
	settings: Settings;
	coins: number;
	/** The game in progress in each mode. */
	games: Partial<Record<Mode, Game>>;
	best: Record<Mode, number>;
}

/** What the end sheet shows. */
export interface Result {
	game: Game;
	best: number;
	newBest: boolean;
	coins: number;
}

const KEY = 'moonstone:v1';
const WRITE_AFTER_MS = 150;
/** Stones look their best in the dark. */
const DEFAULT_THEME = 'plum';

export const defaultSettings = (): Settings => ({
	sound: 0.8,
	music: 0.35,
	motion: 'auto',
	haptics: true,
	hints: true,
	style: 'soft',
	theme: DEFAULT_THEME,
});

export const freshSave = (): SaveData => ({
	v: 1,
	settings: defaultSettings(),
	coins: 0,
	games: {},
	best: { classic: 0, timed: 0, zen: 0 },
});

const isPlayable = (board: Board | undefined) => board?.length === 64 && board.every((piece) => piece && (piece.special === 'moonstone' || STONES.includes(piece.stone!)));

/** Keeps only saved games this version can play. */
function playableGames(games: SaveData['games'] | undefined): SaveData['games'] {
	const kept: SaveData['games'] = {};
	for (const mode of MODES) {
		const game = games?.[mode];
		if (game && !game.over && isPlayable(game.board)) kept[mode] = game;
	}
	return kept;
}

export function load(): SaveData {
	const fresh = freshSave();
	try {
		const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null') as SaveData | null;
		if (saved?.v !== 1) return fresh;
		const settings = { ...fresh.settings, ...saved.settings };
		if (!FREE_THEMES.includes(settings.theme)) settings.theme = DEFAULT_THEME;
		return { ...fresh, ...saved, settings, games: playableGames(saved.games), best: { ...fresh.best, ...saved.best } };
	} catch {
		return fresh;
	}
}

let writeTimer = 0;
let unsaved: SaveData | null = null;

function write() {
	clearTimeout(writeTimer);
	const data = unsaved;
	unsaved = null;
	if (!data) return;
	try {
		localStorage.setItem(KEY, JSON.stringify(data));
	} catch {
		// Storage can be full or blocked (private mode). The game still plays.
	}
}

/** Saves a moment later, so quick changes write once. */
export function store(data: SaveData) {
	unsaved = data;
	clearTimeout(writeTimer);
	writeTimer = window.setTimeout(write, WRITE_AFTER_MS);
}

// The phone can close a backgrounded app before the timer runs, so write at once.
onSleep(write);

/** Ends a game: pays the coins, keeps the best score and frees the mode for a new game. */
export function finishGame(data: SaveData, game: Game): { data: SaveData; result: Result } {
	const oldBest = data.best[game.mode];
	const newBest = game.score > oldBest;
	const coins = Math.floor(game.score / COINS.pointsEach) + (newBest ? COINS.newBest : 0);
	const best = Math.max(oldBest, game.score);
	const games = { ...data.games };
	delete games[game.mode];
	return {
		data: { ...data, coins: data.coins + coins, games, best: { ...data.best, [game.mode]: best } },
		result: { game, best, newBest, coins },
	};
}
