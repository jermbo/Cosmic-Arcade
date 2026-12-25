// Which screen is open. The address holds it (#/item/parsnip), so the back button of the phone works.
import { tick } from 'svelte';

export const TABS = ['search', 'calendar', 'villagers', 'bundles'] as const;
export type Tab = (typeof TABS)[number];
export type Route = { screen: string; id: string | null };

const first = parse();
let route = $state<Route>(first);
let lastTab = $state<Tab>(isTab(first.screen) ? first.screen : 'search');

/** The place of this screen in the history of the app. Each one keeps its scroll position. */
let place: number = history.state?.place ?? 0;
let newest = place;
const scrolls = new Map<number, number>();
let scroller: HTMLElement | null = null;

history.replaceState({ place }, '');

window.addEventListener('hashchange', async () => {
	scrolls.set(place, scroller?.scrollTop ?? 0);
	const known: number | undefined = history.state?.place;
	if (known === undefined) {
		newest = place + 1;
		place = newest;
		scrolls.delete(place);
		history.replaceState({ place }, '');
	} else {
		place = known;
	}
	route = parse();
	if (isTab(route.screen)) lastTab = route.screen;
	await tick();
	// A screen that opens at one part of itself, such as a bundle, sets its own scroll.
	if (!route.id || !isTab(route.screen) || known !== undefined) scroller?.scrollTo({ top: scrolls.get(place) ?? 0 });
});

function parse(): Route {
	const [screen = '', id = null] = location.hash.replace(/^#\/?/, '').split('/');
	return { screen: screen || 'search', id: id && decodeURIComponent(id) };
}

function isTab(screen: string): screen is Tab {
	return (TABS as readonly string[]).includes(screen);
}

export const router = {
	get route(): Route {
		return route;
	},
	/** The tab that is lit. A detail screen keeps the tab it was opened from. */
	get tab(): Tab {
		return lastTab;
	},
	setScroller(element: HTMLElement | null) {
		scroller = element;
	},
	toTop: () => scroller?.scrollTo({ top: 0 }),
	back() {
		if (place > 0) history.back();
		else location.replace(link(lastTab));
	},
	go(screen: string, id?: string) {
		location.hash = link(screen, id);
	},
	/** Opens a screen in place of this one, so that back does not return to a form. */
	swap(screen: string, id?: string) {
		history.replaceState({ place }, '', link(screen, id));
		route = parse();
		if (isTab(route.screen)) lastTab = route.screen;
	},
};

export function link(screen: string, id?: string): string {
	return `#/${screen}${id ? `/${encodeURIComponent(id)}` : ''}`;
}
