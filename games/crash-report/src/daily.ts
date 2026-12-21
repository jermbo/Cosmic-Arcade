import { CONFIG } from './config.ts';
import type { CarId } from './config.ts';
import { formatMoney, LEVELS } from './levels/index.ts';
import { hashText, makeRng } from './sim/rng.ts';

/** The daily crash: the date picks the junction, the traffic and the car, so each player gets the same one. No server. */

export interface DailyPick {
	/** The date, such as "2026-12-19". */
	day: string;
	levelIndex: number;
	car: CarId;
	seed: number;
}

/** What the game keeps of the last day that the player played. */
export interface DailySave {
	day: string;
	best: number;
	wrecks: number;
	chain: number;
	tries: number;
	headline: string;
	/** Days in a row, with this one. */
	streak: number;
}

const DAY_MS = 86_400_000;

function dayNumber(day: string): number {
	return Math.round(Date.parse(`${day}T00:00:00Z`) / DAY_MS);
}

/** The date where the player is. */
export function today(now = new Date()): string {
	return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

/** Goes through a whole list in a shuffled order before any item comes back. */
function takeTurns<T>(list: T[], n: number, name: string): T {
	const order = (round: number): T[] => {
		const rng = makeRng(hashText(`${name}${round}`));
		return list.map((item) => ({ item, at: rng() })).sort((a, b) => a.at - b.at).map((entry) => entry.item);
	};
	const round = Math.floor(n / list.length);
	const now = order(round);
	// The first one must not be the last one of the round before.
	if (now[0] === order(round - 1)[list.length - 1]) [now[0], now[1]] = [now[1], now[0]];
	return now[n - round * list.length];
}

export function dailyPick(day = today()): DailyPick {
	const n = dayNumber(day);
	return {
		day,
		levelIndex: takeTurns(LEVELS.map((_, i) => i), n, 'junction'),
		car: takeTurns(Object.keys(CONFIG.cars) as CarId[], n, 'car'),
		seed: hashText(`daily${day}`),
	};
}

/** The record of a day. A day after the last one makes the streak longer. A gap starts it again. */
export function dailyRecord(saved: DailySave | undefined, day: string): DailySave {
	if (saved?.day === day) return saved;
	const next = saved !== undefined && dayNumber(day) === dayNumber(saved.day) + 1;
	return { day, best: 0, wrecks: 0, chain: 0, tries: 0, headline: '', streak: next ? saved.streak + 1 : 1 };
}

/** The streak to show before the player has played today. */
export function liveStreak(saved: DailySave | undefined, day: string): number {
	return saved && dayNumber(day) - dayNumber(saved.day) <= 1 ? saved.streak : 0;
}

export function dayText(day: string): string {
	return new Date(`${day}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' });
}

export function shareText(pick: DailyPick, record: DailySave): string {
	const lines = [`Crash Report, ${dayText(pick.day)}`, `${LEVELS[pick.levelIndex].name} with the ${CONFIG.cars[pick.car].name}`, `"${record.headline}"`, `${formatMoney(record.best)} · ${record.wrecks} wrecks · chain ${record.chain}`];
	if (record.streak > 1) lines.push(`${record.streak} days in a row`);
	return lines.join('\n');
}

/** Opens the share sheet of a phone, or copies the text. Returns what to tell the player. */
export async function share(text: string): Promise<string> {
	if (navigator.share && window.matchMedia('(pointer: coarse)').matches) {
		try {
			await navigator.share({ text });
			return 'Shared';
		} catch (error) {
			if (error instanceof DOMException && error.name === 'AbortError') return 'Share';
		}
	}
	try {
		await navigator.clipboard.writeText(text);
		return 'Copied';
	} catch {
		return 'Could not copy';
	}
}
