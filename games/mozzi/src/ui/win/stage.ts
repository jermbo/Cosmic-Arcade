/**
 * What a win show works with: the real tiles, things it adds on top, and one way to stop it all.
 * Motion uses the Web Animations API on `transform` and `opacity` only, so the browser can run
 * it without painting each frame, and nothing runs when the show is over.
 */
import type { FxApi } from '../Fx.svelte';

export interface Stage {
	/** Sides of the window, of one tile, and the gap between tiles, in px. */
	size: number;
	cell: number;
	gap: number;
	tiles: HTMLElement[];
	/** The color (0..3) of each tile. */
	colors: number[];
	/** The box that holds the tiles. Added things go in here, in its px. */
	grid: HTMLElement;
	/** Little Mozzi in the status line: its middle and width, seen from the grid. */
	bar: { x: number; y: number; w: number };
	burst: FxApi['burst'];
	buzz(ms: number): void;
	/** Adds an element that goes away with the show. */
	add(cls: string, css: string, html?: string): HTMLElement;
	anim(el: Element | null, frames: Keyframe[], o: KeyframeAnimationOptions): void;
	/** One long motion, from a function of the time in ms that gives a transform. */
	sample(el: Element, delay: number, duration: number, transformAt: (ms: number) => string): void;
	/** Shows or hides an element from a moment on. */
	toggle(el: Element | null, at: number, visible: boolean): void;
	at(ms: number, fn: () => void): void;
	/** Takes everything away and puts the tiles back. */
	stop(): void;
}

const SAMPLE_MS = 25;

/** `board` is the element around the window, `play` the whole play screen. */
export function openStage(board: HTMLElement, play: HTMLElement, colors: number[], fx: FxApi | undefined, buzz: (ms: number) => void): Stage {
	const nodes: HTMLElement[] = [];
	const anims: Animation[] = [];
	const timers: number[] = [];
	const grid = board.querySelector<HTMLElement>('.tiles')!;
	const size = grid.clientWidth;
	const gap = parseFloat(getComputedStyle(grid).columnGap);
	const box = grid.getBoundingClientRect();
	const little = play.querySelector('.status .mozzi');
	const at = little?.getBoundingClientRect();

	const stage: Stage = {
		size,
		gap,
		cell: (size - gap * 3) / 4,
		tiles: [...grid.querySelectorAll<HTMLElement>('.tile')],
		colors,
		grid,
		bar: at ? { x: at.x + at.width / 2 - box.x, y: at.y + at.height / 2 - box.y, w: at.width } : { x: size / 2, y: size * 1.2, w: 46 },
		burst: (...args) => fx?.burst(...args),
		buzz,
		add(cls, css, html = '') {
			const el = document.createElement('span');
			el.className = cls;
			el.style.cssText = css;
			el.innerHTML = html;
			el.setAttribute('aria-hidden', 'true');
			grid.append(el);
			nodes.push(el);
			return el;
		},
		anim(el, frames, o) {
			if (el) anims.push(el.animate(frames, { fill: 'both', ...o }));
		},
		sample(el, delay, duration, transformAt) {
			const n = Math.ceil(duration / SAMPLE_MS);
			const frames = Array.from({ length: n + 1 }, (_, i) => ({ transform: transformAt((i / n) * duration) }));
			stage.anim(el, frames, { delay, duration });
		},
		toggle(el, at, visible) {
			const frames = visible ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 1 }, { opacity: 0 }];
			stage.anim(el, frames, { duration: 1, delay: at, fill: visible ? 'both' : 'forwards' });
		},
		at: (ms, fn) => void timers.push(window.setTimeout(fn, ms)),
		stop() {
			for (const t of timers) clearTimeout(t);
			for (const a of anims) a.cancel();
			for (const n of nodes) n.remove();
		},
	};
	// Little Mozzi jumps into the window, so it leaves the status line.
	stage.toggle(little, 0, false);
	return stage;
}
