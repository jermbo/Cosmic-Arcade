// What the player typed, opened and filtered. It lives until the app closes, so going back shows the same thing.
import type { Season } from '../core/types.ts';

export const view = $state({
	query: '',
	/** The words that the list shows. It follows `query` with a small move. */
	shownQuery: '',
	villagerQuery: '',
	shownVillagerQuery: '',
	/** Item IDs, newest first. */
	recent: [] as string[],
	openBundles: [] as string[],
	stillNeeded: false,
	bundleSeason: null as Season | null,
	/** The filters of the fish page. */
	fishInRain: false,
	fishForBundles: false,
});

const MAX_RECENT = 6;

export function rememberItem(id: string) {
	view.recent = [id, ...view.recent.filter((other) => other !== id)].slice(0, MAX_RECENT);
}
