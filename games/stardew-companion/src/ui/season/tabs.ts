// The tabs of the calendar. Each one answers a question about the chosen season.
import type { IconName } from '../../art/icons.ts';
import type { Farm } from '../../core/farm.ts';

export const SEASON_TABS = ['fish', 'people', 'festivals', 'plants', 'bundles'] as const;
export type SeasonTab = (typeof SEASON_TABS)[number];

export const TAB_LOOK: Record<SeasonTab, { icon: IconName; label: string }> = {
	fish: { icon: 'fish', label: 'Fish' },
	people: { icon: 'gift', label: 'People' },
	festivals: { icon: 'flag', label: 'Festivals' },
	plants: { icon: 'sprout', label: 'Plants' },
	bundles: { icon: 'bundle', label: 'Bundles' },
};

/** A Joja farm has no bundles. */
export const tabsFor = (farm: Farm | null) => SEASON_TABS.filter((tab) => tab !== 'bundles' || farm?.route !== 'joja');
