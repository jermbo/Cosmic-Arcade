// What the player typed, opened and filtered. It lives until the app closes, so going back shows the same thing.
import type { Goal } from '../core/buy.ts';
import type { DayPart } from '../core/fish.ts';
import type { Season } from '../core/types.ts';

export type CraftPart = 'buildings' | 'recipes';

export const view = $state({
	/** The words in the search field of each screen, by the name of the screen. */
	typed: {} as Record<string, string>,
	/** The words that the screen shows. They follow `typed` with a small move. */
	shown: {} as Record<string, string>,
	/** Item IDs, newest first. */
	recent: [] as string[],
	/** Which sections are open, by the id of the section. A section that you never touched is not in here. */
	folds: {} as Record<string, boolean>,
	stillNeeded: false,
	bundleSeason: null as Season | null,
	buyGoal: 'most' as Goal,
	fishPart: 'morning' as DayPart,
	isRaining: false,
	fishForBundles: false,
	craftPart: 'buildings' as CraftPart,
});

const MAX_RECENT = 6;

export function rememberItem(id: string) {
	view.recent = [id, ...view.recent.filter((other) => other !== id)].slice(0, MAX_RECENT);
}

/** The words that a screen looks for. Empty: it shows everything. */
export const wordsOn = (screen: string): string => (view.shown[screen] ?? '').trim();

/** At once, with no move. For a screen that is about to open. */
export function typeWords(screen: string, words: string) {
	view.typed[screen] = words;
	view.shown[screen] = words;
}
