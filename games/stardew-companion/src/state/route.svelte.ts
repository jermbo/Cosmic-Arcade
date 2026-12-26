// Which screen is open. The address holds it (#/item/parsnip), so the back button of the phone works.
import { flushSync } from 'svelte';
import { move } from '../motion/transitions.ts';
import type { Move } from '../motion/transitions.ts';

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

/** The phone already moved the page itself, because the player swiped back. */
let isSwiped = false;
window.addEventListener('popstate', (event) => (isSwiped = event.hasUAVisualTransition ?? false));

window.addEventListener('hashchange', () => {
	const from = { route, place };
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
	const next = parse();
	const kind = moveBetween(from.route, next, place < from.place);
	// A screen that opens at one part of itself, such as a bundle, sets its own scroll.
	const setsOwnTop = next.id && isTab(next.screen) && known === undefined;
	show(next, setsOwnTop ? null : (scrolls.get(place) ?? 0), isSwiped ? null : kind, morphBetween(from.route, next, kind));
	isSwiped = false;
});

/** `top` is where the new screen starts. It is set during the change, so the move already shows the right part. */
function show(next: Route, top: number | null, kind: Move | null, morph?: string) {
	const change = () => {
		route = next;
		if (isTab(next.screen)) lastTab = next.screen;
	};
	const settle = () => {
		if (top !== null) scroller?.scrollTo({ top });
	};
	if (kind) move(kind, change, { morph, settle });
	else {
		flushSync(change);
		settle();
	}
}

function moveBetween(from: Route, to: Route, isBack: boolean): Move {
	if (isTab(from.screen) && isTab(to.screen)) return TABS.indexOf(to.screen) < TABS.indexOf(from.screen) ? 'left' : 'right';
	return isBack ? 'back' : 'forward';
}

/** The item or villager whose picture is on both screens. */
function morphBetween(from: Route, to: Route, kind: Move): string | undefined {
	const detail = kind === 'back' ? from : to;
	return detail.id && (detail.screen === 'item' || detail.screen === 'villager') ? `${detail.screen}/${detail.id}` : undefined;
}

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
		show(parse(), 0, 'forward');
	},
};

export function link(screen: string, id?: string): string {
	return `#/${screen}${id ? `/${encodeURIComponent(id)}` : ''}`;
}
