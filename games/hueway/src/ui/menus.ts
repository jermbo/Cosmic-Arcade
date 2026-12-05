/** Shared bits of the menus: level blurbs and day labels. */
import { parseKey } from '../core/daily.ts';
import type { Level } from '../core/types.ts';
import { LEVEL_SHAPE } from '../core/types.ts';

export const LEVEL_BLURB: Record<Level, string> = {
	easy: 'Small and friendly. A good warm-up.',
	medium: 'A little roomier, a few more colors.',
	hard: 'Longer lines that wind around each other.',
	expert: 'Big board. Plan before you draw.',
	master: 'The biggest board. Take your time.',
};

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function dayLabel(key: string) {
	const d = parseKey(key);
	return `${DAY_NAMES[d.getDay()]} ${d.getDate()} ${d.toLocaleString('en', { month: 'short' })}`;
}

export const sizeText = (l: Level) => `${LEVEL_SHAPE[l].size}×${LEVEL_SHAPE[l].size}`;
