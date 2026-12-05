/** Level names and day labels, shared by the menus and the app. */
import { parseKey } from '../core/daily.ts';
import type { Level } from '../core/types.ts';

export const LEVEL_INFO: Record<Level, { name: string; needs: string; blurb: string }> = {
	easy: { name: 'Easy', needs: 'Lines', blurb: 'Rows and columns are enough. More clues to start.' },
	medium: { name: 'Medium', needs: 'Used pairs', blurb: 'Few clues. Keep track of which pairs are taken.' },
	hard: { name: 'Hard', needs: 'Pair hunt', blurb: 'Like Medium, plus one moment where you ask “where can this pair go?”' },
	expert: { name: 'Expert', needs: 'Trades', blurb: 'Needs the trade rule: two rows swap their values in pairs.' },
};

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function dayLabel(key: string) {
	const d = parseKey(key);
	return `${DAY_NAMES[d.getDay()]} ${d.getDate()} ${d.toLocaleString('en', { month: 'short' })}`;
}
