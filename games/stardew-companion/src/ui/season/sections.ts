// The parts of the season guide. Each one is a tile on the calendar and a page of its own (#/season/fish).
import type { IconName } from '../../art/icons.ts';
import type { Farm } from '../../core/farm.ts';
import { fishIn, giftsIn, leavingAfter, plantsIn, wantedIn, wildIn } from '../../core/seasons.ts';
import type { Season } from '../../core/types.ts';

export const SECTIONS = ['last-chance', 'fish', 'plant', 'wild', 'bundles', 'gifts'] as const;
export type SectionId = (typeof SECTIONS)[number];

/** `title` is on the page and `label` on the tile. `count` is the number on the tile. */
type Section = { icon: IconName; label: string; title: (season: Season) => string; count: (farm: Farm | null, season: Season) => number };

export const SECTION: Record<SectionId, Section> = {
	'last-chance': { icon: 'hourglass', label: 'Last chance', title: (season) => `Before ${season} ends`, count: (farm, season) => leavingAfter(farm, season).length },
	fish: { icon: 'fish', label: 'Fish', title: (season) => `Fish in ${season}`, count: (_, season) => fishIn(season).now.length },
	plant: { icon: 'sprout', label: 'Plant', title: (season) => `Plant in ${season}`, count: (_, season) => plantsIn(season).crops.length },
	wild: { icon: 'berries', label: 'Wild food', title: (season) => `Wild food in ${season}`, count: (_, season) => wildIn(season).now.length },
	bundles: { icon: 'bundle', label: 'Bundles', title: (season) => `For bundles in ${season}`, count: (farm, season) => wantedIn(farm, season).length },
	gifts: { icon: 'gift', label: 'Gifts', title: (season) => `Birthday gifts in ${season}`, count: (_, season) => giftsIn(season).length },
};

export const isSection = (id: string | null): id is SectionId => (SECTIONS as readonly (string | null)[]).includes(id);
