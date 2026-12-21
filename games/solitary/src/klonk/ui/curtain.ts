import { settings } from '../../store/settings.ts';

// A placeholder screen change for Klonk: a panel drops over the screen, shows a title, and lifts.
// The screen behind changes while it is covered. Motion is transform and opacity only.

export interface CurtainCard {
	title: string;
	sub?: string;
	/** Colors the panel: a start, an end, or a plain change. */
	tone?: 'start' | 'end' | 'plain';
	/** How long the title stays, in ms. */
	hold?: number;
}

const COVER_MS = 320;
const LIFT_MS = 320;

let el: HTMLElement | null = null;
let busy: Promise<void> = Promise.resolve();

const wait = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms));

function reduced(): boolean {
	return settings.reduceMotion || matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Cover the screen, run `swap` while it is covered, then lift. A second call waits for the first.
 * Resolves once the curtain is gone.
 */
export function curtain(card: CurtainCard, swap: () => void = () => {}): Promise<void> {
	busy = busy.then(() => play(card, swap));
	return busy;
}

async function play(card: CurtainCard, swap: () => void) {
	if (!el) {
		el = document.createElement('div');
		el.className = 'curtain';
		el.setAttribute('role', 'status');
		el.setAttribute('aria-live', 'assertive');
		document.body.append(el);
	}
	const curtainEl = el;
	curtainEl.className = `curtain curtain--${card.tone ?? 'plain'}${reduced() ? ' curtain--still' : ''}`;
	curtainEl.innerHTML = `<div class="curtain__card"><b>${card.title}</b>${card.sub ? `<small>${card.sub}</small>` : ''}</div>`;
	curtainEl.hidden = false;
	void curtainEl.offsetWidth;
	curtainEl.classList.add('is-in');
	await wait(COVER_MS);
	try {
		swap();
	} catch (error) {
		console.error(error);
	}
	await wait(card.hold ?? 700);
	curtainEl.classList.remove('is-in');
	curtainEl.classList.add('is-out');
	await wait(LIFT_MS);
	curtainEl.hidden = true;
	curtainEl.classList.remove('is-out');
}
