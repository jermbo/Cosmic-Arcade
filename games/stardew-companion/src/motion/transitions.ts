// Moves between two looks of the page, made with the View Transitions API. The styles are in transitions.css.
// A browser without it, or a player who wants less motion, gets the new look right away.
import { flushSync } from 'svelte';

/** Pages: forward, back, left, right. Parts: glide (rows move to their new place), sheet-left, sheet-right. The whole screen: light. */
export type Move = 'forward' | 'back' | 'left' | 'right' | 'glide' | 'sheet-left' | 'sheet-right' | 'light';

const MAX_GLIDING = 24;
const root = document.documentElement;
const wantsLess = window.matchMedia('(prefers-reduced-motion: reduce)');

let current: ViewTransition | null = null;
let named: HTMLElement[] = [];

/**
 * `morph` is the data-morph of a picture that is on both pages, such as "item/parsnip". It flies from one to the other.
 * `settle` runs when the new parts are on the page, for example to scroll.
 */
export function move(kind: Move, change: () => void, { morph, settle }: { morph?: string; settle?: () => void } = {}) {
	const update = () => {
		flushSync(change);
		settle?.();
	};
	if (!document.startViewTransition || wantsLess.matches || document.hidden) return update();

	root.dataset.move = kind;
	nameParts(kind, morph);
	const transition = document.startViewTransition(() => {
		update();
		nameParts(kind, morph);
	});
	current = transition;
	// A newer move stops this one. That is fine: the change itself is always made.
	transition.ready.catch(() => {});
	transition.finished
		.catch(() => {})
		.then(() => {
			if (current !== transition) return;
			current = null;
			clearNames();
			delete root.dataset.move;
		});
}

function nameParts(kind: Move, morph?: string) {
	clearNames();
	if (morph) {
		const picture = [...document.querySelectorAll<HTMLElement>('[data-morph]')].find((element) => element.dataset.morph === morph && isOnScreen(element));
		if (picture) giveName(picture, 'hero');
	}
	if (kind !== 'glide') return;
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

function isOnScreen(element: HTMLElement): boolean {
	const box = element.getBoundingClientRect();
	return box.height > 0 && box.bottom > 0 && box.top < window.innerHeight;
}
