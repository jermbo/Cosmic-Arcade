// What the player typed, opened and filtered. It lives until the app closes, so going back shows the same thing.
import type { Goal } from '../core/buy.ts';
import type { DayPart } from '../core/fish.ts';
import type { Season } from '../core/types.ts';

export const view = $state({
	query: '',
	/** The words that the list shows. It follows `query` with a small move. */
	shownQuery: '',
	villagerQuery: '',
	shownVillagerQuery: '',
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
});

const MAX_RECENT = 6;

export function rememberItem(id: string) {
	view.recent = [id, ...view.recent.filter((other) => other !== id)].slice(0, MAX_RECENT);
}
