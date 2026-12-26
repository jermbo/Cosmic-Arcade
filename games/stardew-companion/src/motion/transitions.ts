// Moves between two looks of the page, made with the View Transitions API. moves.css has the timing and the ways.
//
// Three rules keep them good:
// 1. The thing you tapped becomes the thing you get. Nothing is wiped or swapped behind a box.
// 2. The content is there from the first frame. Nothing arrives empty.
// 3. Only position, size, turn and opacity move. A phone does those without work, also the first time.
import { flushSync } from 'svelte';
import { wantsLessMotion } from './less-motion.ts';
import { isOnScreen } from './origin.ts';
import { spreadLight } from './pixel-light.ts';

/**
 * Pages: open (a row grows into its page), back (the page becomes that row again), left and right (the tabs).
 * Parts: glide (rows go to their new place), next and previous (a tab inside a page), later and earlier (the calendar turns a page). The whole screen: light.
 */
export type Move = 'open' | 'back' | 'left' | 'right' | 'glide' | 'next' | 'previous' | 'later' | 'earlier' | 'light';

export type MoveOptions = {
	/** The row that grows into the page. With "back" it is looked up when the old page is there again. */
	findRow?: () => HTMLElement | undefined;
	/** Runs when the new parts are on the page, for example to scroll. */
	settle?: () => void;
	/** Runs when the move becomes visible. The sound starts here, so you hear what you see. */
	onStart?: () => void;
	onEnd?: () => void;
};

const MAX_GLIDING = 24;
const root = document.documentElement;
let current: ViewTransition | null = null;
let named: HTMLElement[] = [];

/** Other work can wait for this, so that a move gets the whole phone. */
export async function whenStill() {
	while (current) await current.finished.catch(() => {});
}

export function move(kind: Move, change: () => void, { findRow, settle, onStart, onEnd }: MoveOptions = {}) {
	const update = () => {
		flushSync(change);
		settle?.();
	};
	if (!document.startViewTransition || wantsLessMotion() || document.hidden) {
		update();
		onStart?.();
		onEnd?.();
		return;
	}

	root.dataset.move = kind;
	nameParts(kind, 'before', findRow);
	const transition = document.startViewTransition(() => {
		update();
		nameParts(kind, 'after', findRow);
	});
	current = transition;
	transition.ready
		.then(() => {
			if (kind === 'light') spreadLight();
			onStart?.();
		})
		// A newer move stopped this one. That is fine: the change itself is always made.
		.catch(() => onStart?.());
	transition.finished
		.catch(() => {})
		.then(() => {
			if (current === transition) {
				current = null;
				clearNames();
				delete root.dataset.move;
			}
			onEnd?.();
		});
}

/** Two parts with the same name, one before and one after, are one thing to the browser. It carries the first to the second. */
function nameParts(kind: Move, when: 'before' | 'after', findRow?: MoveOptions['findRow']) {
	clearNames();
	if (kind === 'glide') return nameRows();
	if (kind !== 'open' && kind !== 'back') return;

	const page = document.querySelector<HTMLElement>('.app__main')!;
	const isListSide = (kind === 'open') === (when === 'before');
	if (!isListSide) {
		giveName(page, 'card');
		const back = page.querySelector<HTMLElement>('.page-head__back');
		if (back && isOnScreen(back)) giveName(back, 'back-button');
		return nameInside(page.querySelector('.page-head'));
	}
	giveName(page, 'table');
	const row = findRow?.();
	if (!row || !isOnScreen(row)) return;
	giveName(row, 'card');
	nameInside(row);
}

/** The picture and the name are on the row and on the page, so they travel by themselves. */
function nameInside(part: Element | null) {
	const picture = part?.querySelector<HTMLElement>('[data-part="picture"]');
	const name = part?.querySelector<HTMLElement>('[data-part="name"]');
	if (picture && isOnScreen(picture)) giveName(picture, 'picture');
	if (name && isOnScreen(name)) giveName(name, 'name');
}

function nameRows() {
	const used = new Set<string>();
	for (const part of document.querySelectorAll<HTMLElement>('[data-glide]')) {
		const name = `glide-${part.dataset.glide?.replace(/[^\w-]/g, '-')}`;
		if (used.size >= MAX_GLIDING) break;
		if (used.has(name) || !isOnScreen(part)) continue;
		used.add(name);
		giveName(part, name);
	}
}

function giveName(element: HTMLElement, name: string) {
	element.style.setProperty('view-transition-name', name);
	named.push(element);
}

function clearNames() {
	for (const element of named) element.style.removeProperty('view-transition-name');
	named = [];
}
