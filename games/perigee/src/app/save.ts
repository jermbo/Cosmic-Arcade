/** Everything the game keeps between visits, in one localStorage entry. */
import { onSleep } from '@arcade/app-life';
import type { LessonId } from '../core/coach.ts';
import { BOARDS, type GearKind, RELICS, SUITS } from '../core/gear.ts';
import { freshGoals, GOALS_AT_ONCE, type GoalsSave, type GoalView, settleGoals } from '../core/goals.ts';
import { powerInfo } from '../core/powers.ts';
import type { EndReason, PowerId, PowerLevels, RunStats, WorldId } from '../core/types.ts';
import type { Quality } from '../engine/stage.ts';

export interface Settings {
	sound: number; // 0..1
	music: number; // 0..1
	vibration: boolean;
	/** 'auto' follows the device setting. */
	motion: 'auto' | 'full' | 'calm';
	quality: Quality;
}

export interface SaveData {
	v: 1;
	settings: Settings;
	shards: number;
	world: WorldId;
	best: Record<WorldId, { score: number; meters: number }>;
	goals: GoalsSave;
	owned: string[];
	worn: Record<GearKind, string>;
	powers: PowerLevels;
	learned: LessonId[];
}

/** What the end screen shows. */
export interface Result {
	world: WorldId;
	reason: EndReason;
	stats: RunStats;
	isBest: boolean;
	best: number;
	goals: GoalView[];
	reward: number;
}

const KEY = 'perigee:v1';
const WRITE_AFTER_MS = 150;

export const freshSave = (): SaveData => ({
	v: 1,
	settings: { sound: 0.8, music: 0.6, vibration: true, motion: 'auto', quality: 'auto' },
	shards: 0,
	world: 'ring',
	best: { ring: { score: 0, meters: 0 }, temple: { score: 0, meters: 0 } },
	goals: freshGoals(),
	owned: [SUITS[0].id, BOARDS[0].id, RELICS[0].id],
	worn: { suit: SUITS[0].id, board: BOARDS[0].id, relic: RELICS[0].id },
	powers: { magnet: 0, shield: 0, surge: 0 },
	learned: [],
});

export function load(): SaveData {
	const fresh = freshSave();
	try {
		const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null') as SaveData | null;
		if (saved?.v !== 1) return fresh;
		return {
			...fresh, ...saved,
			settings: { ...fresh.settings, ...saved.settings },
			best: { ...fresh.best, ...saved.best },
			worn: { ...fresh.worn, ...saved.worn },
			powers: { ...fresh.powers, ...saved.powers },
			goals: saved.goals?.active?.length === GOALS_AT_ONCE ? saved.goals : fresh.goals,
		};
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

/** Ends a run: pays the shards and goals, and keeps the best run. */
export function finishRun(data: SaveData, world: WorldId, reason: EndReason, stats: RunStats): { data: SaveData; result: Result } {
	const { views, reward, goals } = settleGoals(data.goals, stats);
	const old = data.best[world];
	const score = Math.floor(stats.score);
	const best = { score: Math.max(old.score, score), meters: Math.max(old.meters, Math.floor(stats.distance)) };
	return {
		data: { ...data, goals, shards: data.shards + stats.shards + reward, best: { ...data.best, [world]: best } },
		result: { world, reason, stats, isBest: score > old.score, best: best.score, goals: views, reward },
	};
}

export function buyGear(data: SaveData, id: string, price: number): SaveData {
	if (data.shards < price || data.owned.includes(id)) return data;
	return { ...data, shards: data.shards - price, owned: [...data.owned, id] };
}

/** The price of the next level, or null at the top level. */
export const upgradePrice = (data: SaveData, power: PowerId): number | null => powerInfo(power).prices[data.powers[power]] ?? null;

export function buyUpgrade(data: SaveData, power: PowerId): SaveData {
	const price = upgradePrice(data, power);
	if (price === null || data.shards < price) return data;
	return { ...data, shards: data.shards - price, powers: { ...data.powers, [power]: data.powers[power] + 1 } };
}
