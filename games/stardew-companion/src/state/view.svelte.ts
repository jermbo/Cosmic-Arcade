// What the player typed, opened and filtered. It lives until the app closes, so going back shows the same thing.
import type { Season } from '../core/types.ts';
import type { SeasonTab } from '../ui/season/tabs.ts';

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
	/** The open tab of the calendar, and its filters for fish. */
	seasonTab: 'fish' as SeasonTab,
	fishInRain: false,
	fishForBundles: false,
});

const MAX_RECENT = 6;

export function rememberItem(id: string) {
	view.recent = [id, ...view.recent.filter((other) => other !== id)].slice(0, MAX_RECENT);
}
