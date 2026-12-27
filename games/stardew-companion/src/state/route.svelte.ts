// Which screen is open. The address holds it (#/item/parsnip), so the back button of the phone works.
import { flushSync } from 'svelte';
import { findRow, originOf, rowOf, takeTap } from '../motion/origin.ts';
import type { Origin } from '../motion/origin.ts';
import { move } from '../motion/transitions.ts';
import type { Move } from '../motion/transitions.ts';
import { playPage } from '../sound/page-cue.ts';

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
/** The row that each place was opened from, so that it can become that row again. */
const origins = new Map<number, Origin>();
let page: HTMLElement | null = null;
/** A part of the page that scrolls in place of the page, such as the open tab of the calendar. */
let part: HTMLElement | null = null;

history.replaceState({ place }, '');

/** The phone already moved the page itself, because the player swiped back. */
let isSwiped = false;
window.addEventListener('popstate', (event) => (isSwiped = event.hasUAVisualTransition ?? false));

window.addEventListener('hashchange', () => {
	const from = { route, place };
	const tapped = takeTap();
	scrolls.set(place, (part ?? page)?.scrollTop ?? 0);
	const known: number | undefined = history.state?.place;
	if (known === undefined) {
		newest = place + 1;
		place = newest;
		scrolls.delete(place);
		origins.delete(place);
		if (tapped) origins.set(place, originOf(tapped));
		history.replaceState({ place }, '');
	} else {
		place = known;
	}
	const next = parse();
	const origin = origins.get(from.place);
	const kind = moveBetween(from.route, next, place < from.place, Boolean(tapped?.closest('.tab-bar')));
	// A screen that opens at one part of itself, such as a bundle, sets its own scroll.
	const setsOwnTop = next.id && isTab(next.screen) && known === undefined;
	show(next, {
		kind,
		top: setsOwnTop ? null : (scrolls.get(place) ?? 0),
		findRow: kind === 'back' ? () => origin && findRow(origin) : () => tapped && rowOf(tapped),
	});
	isSwiped = false;
});

/** `top` is where the new screen starts. It is set during the change, so the move already shows the right part. */
type Way = { kind: Move; top: number | null; findRow?: () => HTMLElement | undefined };

function show(next: Route, { kind, top, findRow }: Way) {
	const change = () => {
		route = next;
		if (isTab(next.screen)) lastTab = next.screen;
	};
	const settle = () => {
		if (top !== null) router.toTop(top);
	};
	const onStart = () => playPage(kind, next.screen, next.id);
	if (isSwiped) {
		flushSync(change);
		settle();
		return onStart();
	}
	move(kind, change, { findRow, settle, onStart });
}

function moveBetween(from: Route, to: Route, isBack: boolean, isTabTap: boolean): Move {
	if (isTab(to.screen) && (isTab(from.screen) || isTabTap)) {
		const way = TABS.indexOf(to.screen) - TABS.indexOf(isTab(from.screen) ? from.screen : lastTab);
		if (way === 0) return 'back';
		return way < 0 ? 'left' : 'right';
	}
	return isBack ? 'back' : 'open';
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
	setPage(element: HTMLElement | null) {
		page = element;
	},
	setPart(element: HTMLElement | null) {
		part = element;
	},
	/** At once, because this is often a part of a move. */
	toTop: (top = 0) => (part ?? page)?.scrollTo({ top, behavior: 'instant' }),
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
		show(parse(), { kind: 'open', top: 0 });
	},
};

export function link(screen: string, id?: string): string {
	return `#/${screen}${id ? `/${encodeURIComponent(id)}` : ''}`;
}
