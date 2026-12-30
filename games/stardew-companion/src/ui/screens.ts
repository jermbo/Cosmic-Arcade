// Every screen, by its name in the address. To add a screen, add a line here.
import type { Component } from 'svelte';
import type { Farm } from '../core/farm.ts';
import type { Route } from '../state/address.ts';
import { store } from '../state/save.svelte.ts';
import AnimalScreen from './screens/AnimalScreen.svelte';
import BundlesScreen from './screens/BundlesScreen.svelte';
import CalendarScreen from './screens/CalendarScreen.svelte';
import FarmEditScreen from './screens/FarmEditScreen.svelte';
import FarmNewScreen from './screens/FarmNewScreen.svelte';
import FarmsScreen from './screens/FarmsScreen.svelte';
import ItemScreen from './screens/ItemScreen.svelte';
import RemixScreen from './screens/RemixScreen.svelte';
import SearchScreen from './screens/SearchScreen.svelte';
import SettingsScreen from './screens/SettingsScreen.svelte';
import VillagerScreen from './screens/VillagerScreen.svelte';
import VillagersScreen from './screens/VillagersScreen.svelte';

type Props = Record<string, unknown>;
type Screen = { Part: Component<any>; props: Props };
/** Gives the screen what it needs from the address. null: the address does not have it. */
type Opener = (id: string | null) => Screen | null;

const SCREENS: Record<string, Opener> = {
	search: plain(SearchScreen),
	calendar: plain(CalendarScreen),
	villagers: plain(VillagersScreen),
	bundles: (id) => ({ Part: BundlesScreen, props: { openId: id } }),
	item: withId(ItemScreen),
	animal: withId(AnimalScreen),
	villager: withId(VillagerScreen),
	farms: plain(FarmsScreen),
	'farm-new': plain(FarmNewScreen),
	'farm-edit': withFarm(FarmEditScreen),
	'farm-setup': withFarm(RemixScreen),
	settings: plain(SettingsScreen),
};

/** An address that leads nowhere opens the search. */
export function screenFor({ screen, id }: Route): Screen {
	const open = Object.hasOwn(SCREENS, screen) ? SCREENS[screen] : SCREENS.search;
	return open(id) ?? { Part: SearchScreen, props: {} };
}

function plain(Part: Component): Opener {
	return () => ({ Part, props: {} });
}

function withId(Part: Component<{ id: string }>): Opener {
	return (id) => (id ? { Part, props: { id } } : null);
}

function withFarm(Part: Component<{ farm: Farm }>): Opener {
	return (id) => {
		const farm = id ? store.getFarm(id) : null;
		return farm && { Part, props: { farm } };
	};
}
