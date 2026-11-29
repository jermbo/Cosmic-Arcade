const HOVER_DELAY_MS = 160;
const SCROLL_STEP_PX = 320;
const WIDTH_TRANSITION_MS = 340;

const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Row scroll uses CSS scroll-snap (`scroll-snap-type: x proximity` on the track).
 * This file handles: which strip is open, hover delay, arrow nudges, and keeping
 * the expanded strip in view while its width animates.
 */
export function initStripsRow(root: HTMLElement) {
	const track = root.querySelector<HTMLElement>('[data-strips-track]');
	if (!track) return;

	const strips = [...root.querySelectorAll<HTMLElement>('[data-strip]')];
	if (strips.length === 0) return;

	let clickedIndex = strips.findIndex((strip) => strip.classList.contains('game-strip--open'));
	if (clickedIndex < 0) clickedIndex = 0;

	let hoverTimer: ReturnType<typeof setTimeout> | null = null;
	let revealTimer: ReturnType<typeof setTimeout> | null = null;

	const revealStrip = (strip: HTMLElement) => {
		const pad = 8;
		const scrollBehavior: ScrollBehavior = reducedMotion() ? 'auto' : 'smooth';

		const stripStart = strip.offsetLeft;
		const stripEnd = stripStart + strip.offsetWidth;
		const viewStart = track.scrollLeft;
		const viewEnd = viewStart + track.clientWidth;

		let target = viewStart;
		if (stripEnd > viewEnd - pad) {
			target = stripEnd - track.clientWidth + pad;
		} else if (stripStart < viewStart + pad) {
			target = stripStart - pad;
		} else {
			return;
		}

		const maxScroll = track.scrollWidth - track.clientWidth;
		track.scrollTo({ left: Math.max(0, Math.min(target, maxScroll)), behavior: scrollBehavior });
	};

	const scheduleReveal = (strip: HTMLElement) => {
		if (revealTimer) clearTimeout(revealTimer);
		requestAnimationFrame(() => revealStrip(strip));
		if (reducedMotion()) return;
		revealTimer = setTimeout(() => revealStrip(strip), WIDTH_TRANSITION_MS);
	};

	const setOpen = (index: number | null) => {
		strips.forEach((strip, i) => {
			const open = index === i;
			strip.classList.toggle('game-strip--open', open);
			const toggle = strip.querySelector<HTMLButtonElement>('.game-strip__toggle');
			const panel = strip.querySelector<HTMLElement>('.game-strip__panel');
			toggle?.setAttribute('aria-expanded', String(open));
			if (panel) {
				if (open) panel.removeAttribute('hidden');
				else panel.setAttribute('hidden', '');
			}
		});

		if (index !== null) {
			scheduleReveal(strips[index]!);
		}
	};

	setOpen(clickedIndex);
	requestAnimationFrame(() => revealStrip(strips[clickedIndex]!));

	const scrollBy = (delta: number) => {
		track.scrollBy({
			left: delta,
			behavior: reducedMotion() ? 'auto' : 'smooth',
		});
	};

	root.querySelector('[data-strips-prev]')?.addEventListener('click', () => scrollBy(-SCROLL_STEP_PX));
	root.querySelector('[data-strips-next]')?.addEventListener('click', () => scrollBy(SCROLL_STEP_PX));

	strips.forEach((strip, index) => {
		const toggle = strip.querySelector<HTMLButtonElement>('.game-strip__toggle');

		toggle?.addEventListener('click', () => {
			clickedIndex = index;
			setOpen(index);
		});

		toggle?.addEventListener('focus', () => {
			clickedIndex = index;
			setOpen(index);
		});

		strip.addEventListener('mouseenter', () => {
			if (hoverTimer) clearTimeout(hoverTimer);
			hoverTimer = setTimeout(() => setOpen(index), HOVER_DELAY_MS);
		});

		strip.addEventListener('mouseleave', () => {
			if (hoverTimer) clearTimeout(hoverTimer);
		});
	});

	root.addEventListener('mouseleave', () => setOpen(clickedIndex));
}