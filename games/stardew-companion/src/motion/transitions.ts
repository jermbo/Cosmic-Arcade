// Moves between two looks of the page, made with the View Transitions API. moves.css has the timing and the ways.
//
// Three rules keep them good:
// 1. The thing you tapped becomes the thing you get. Nothing is wiped or swapped behind a box.
// 2. The content is there from the first frame. Nothing arrives empty.
// 3. Only position, size, turn and opacity move. A phone does those without work, also the first time.
import { flushSync } from 'svelte';
import { wantsLessMotion } from './less-motion.ts';
import { isOnScreen } from './origin.ts';

/**
 * Pages: open (a row grows into its page), back (the page becomes that row again), left and right (the tabs).
 * Parts: glide (rows go to their new place), later and earlier (another season). The whole screen: light.
 * moves.css knows the move by its type: `:active-view-transition-type(open)`.
 */
export type Move = 'open' | 'back' | 'left' | 'right' | 'glide' | 'later' | 'earlier' | 'light';

export type MoveOptions = {
	/** The row that grows into the page. With "back" it is looked up when the old page is there again. */
	findRow?: () => HTMLElement | undefined;
	/** Runs when the new parts are on the page, for example to scroll. */
	settle?: () => void;
	/** Runs when the move becomes visible. The sound starts here, so you hear what you see. */
	onStart?: () => void;
	onEnd?: () => void;
};

// Older browsers have no types, and without them the moves make no sense. There everything changes at once.
const canMove = 'ViewTransition' in window && 'types' in ViewTransition.prototype;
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
	if (!canMove || wantsLessMotion() || document.hidden) {
		update();
		onStart?.();
		onEnd?.();
		return;
	}

	nameParts(kind, 'before', findRow);
	const transition = document.startViewTransition({
		types: [kind],
		update() {
			update();
			nameParts(kind, 'after', findRow);
		},
	});
	current = transition;
	// A newer move can stop this one. That is fine: the change itself is always made.
	transition.ready.catch(() => {}).then(() => onStart?.());
	transition.finished
		.catch(() => {})
		.then(() => {
			if (current === transition) {
				current = null;
				clearNames();
			}
			onEnd?.();
		});
}

/** Two parts with the same name, one before and one after, are one thing to the browser. It carries the first to the second. */
function nameParts(kind: Move, when: 'before' | 'after', findRow?: MoveOptions['findRow']) {
	clearNames();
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

function giveName(element: HTMLElement, name: string) {
	element.style.setProperty('view-transition-name', name);
	named.push(element);
}

function clearNames() {
	for (const element of named) element.style.removeProperty('view-transition-name');
	named = [];
}
