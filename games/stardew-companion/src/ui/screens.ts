// Every screen, by its name in the address. To add a screen, add a line here.
import type { Component } from 'svelte';
import type { Farm } from '../core/farm.ts';
import type { Route } from '../state/address.ts';
import { store } from '../state/save.svelte.ts';
import AnimalScreen from './screens/AnimalScreen.svelte';
import AnimalsScreen from './screens/AnimalsScreen.svelte';
import BuildingScreen from './screens/BuildingScreen.svelte';
import BundlesScreen from './screens/BundlesScreen.svelte';
import BuyScreen from './screens/BuyScreen.svelte';
import CalendarScreen from './screens/CalendarScreen.svelte';
import CraftScreen from './screens/CraftScreen.svelte';
import FarmEditScreen from './screens/FarmEditScreen.svelte';
import FarmNewScreen from './screens/FarmNewScreen.svelte';
import FarmsScreen from './screens/FarmsScreen.svelte';
import FishScreen from './screens/FishScreen.svelte';
import GiftsScreen from './screens/GiftsScreen.svelte';
import ItemScreen from './screens/ItemScreen.svelte';
import PlanScreen from './screens/PlanScreen.svelte';
import RemixScreen from './screens/RemixScreen.svelte';
import SearchScreen from './screens/SearchScreen.svelte';
import SettingsScreen from './screens/SettingsScreen.svelte';
import VillagerScreen from './screens/VillagerScreen.svelte';
import VillagersScreen from './screens/VillagersScreen.svelte';
import WildScreen from './screens/WildScreen.svelte';

type Props = Record<string, unknown>;
/** With `hasSeason`, the season buttons stand above it. With `find`, it has a search field that says these words. */
type Screen = { Part: Component<any>; props: Props; hasSeason?: boolean; find?: string };
/** Gives the screen what it needs from the address. null: the address does not have it. */
type Opener = (id: string | null) => Screen | null;

const SCREENS: Record<string, Opener> = {
	buy: withSeason(BuyScreen, 'Find a seed'),
	fish: withSeason(FishScreen, 'Find a fish'),
	gifts: withSeason(GiftsScreen, 'Find a villager or a gift'),
	animals: plain(AnimalsScreen, 'Find an animal or a product'),
	craft: plain(CraftScreen, 'Find a building or a recipe'),
	search: plain(SearchScreen, 'Search everything'),
	plan: withSeason(PlanScreen, 'Find a seed'),
	calendar: withSeason(CalendarScreen, 'Find a festival or an item'),
	wild: withSeason(WildScreen, 'Find wild food or a tree'),
	villagers: plain(VillagersScreen, 'Find a villager or a gift'),
	bundles: (id) => ({ Part: BundlesScreen, props: { openId: id }, find: store.farm?.route === 'joja' ? undefined : 'Find a bundle or an item' }),
	item: withId(ItemScreen),
	animal: withId(AnimalScreen),
	building: withId(BuildingScreen),
	villager: withId(VillagerScreen),
	farms: plain(FarmsScreen),
	'farm-new': plain(FarmNewScreen),
	'farm-edit': withFarm(FarmEditScreen),
	'farm-setup': withFarm(RemixScreen),
	settings: plain(SettingsScreen),
};

/** An address that leads nowhere opens the first tab. */
export function screenFor({ screen, id }: Route): Screen {
	const open = Object.hasOwn(SCREENS, screen) ? SCREENS[screen] : SCREENS.buy;
	return open(id) ?? SCREENS.buy(null)!;
}

function plain(Part: Component, find?: string): Opener {
	return () => ({ Part, props: {}, find });
}

function withSeason(Part: Component, find: string): Opener {
	return () => ({ Part, props: {}, find, hasSeason: true });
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
