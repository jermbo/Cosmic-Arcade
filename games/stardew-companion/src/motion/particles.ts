// Small things in the air: petals, warm dust, leaves and snow with a new season, fireflies at night, and paper when a bundle is done.
// Here each piece gets its own size, speed and place. particles.css moves them, so the phone keeps them smooth while the page is busy.
import { batterySaver } from '@arcade/app-life';
import type { Season } from '../core/types.ts';
import { wantsLessMotion } from './less-motion.ts';
import { sky } from './sky.ts';

type Weather = Season | 'fireflies';
type Range = [low: number, high: number];
/** Size in pixels, times in seconds. A `beat` is one swing to the side. */
type Kind = { count: number; size: Range; time: Range; beat: Range; sway: Range; colors: string[] };

const WEATHER: Record<Weather, Kind> = {
	spring: { count: 24, size: [9, 17], time: [5, 9], beat: [1.5, 2.6], sway: [22, 60], colors: ['#ffd3df', '#f7a9c0', '#fff1f5', '#f28bad'] },
	summer: { count: 26, size: [4, 11], time: [5, 9], beat: [2.2, 4], sway: [14, 46], colors: ['#ffd34d', '#ffe07a', '#ffb92e'] },
	fall: { count: 20, size: [13, 24], time: [5.5, 9], beat: [1.3, 2.3], sway: [34, 84], colors: ['#e8842c', '#d9a531', '#c4472f', '#a85a24'] },
	winter: { count: 38, size: [4, 12], time: [5, 9], beat: [2.4, 4.4], sway: [10, 34], colors: ['#9cc6ea', '#b5d6f2', '#86b6df'] },
	fireflies: { count: 16, size: [6, 10], time: [6, 9], beat: [1.8, 3.4], sway: [24, 70], colors: ['#eaff8a', '#ffe98a'] },
};
const PAPER = ['#f4bf38', '#5fa83f', '#f08fb0', '#6fd3e8', '#ef8b2c', '#fbf6e6'];

const between = ([low, high]: Range) => low + Math.random() * (high - low);
const pick = <Value>(all: Value[]) => all[Math.floor(Math.random() * all.length)];

/** A layer of pieces. `lastMove` is the animation that ends the life of a piece. */
function release(className: string, pieces: Record<string, string | number>[], lastMove: string): HTMLElement {
	const layer = document.createElement('div');
	layer.className = className;
	for (const settings of pieces) {
		const piece = document.createElement('i');
		for (const [name, value] of Object.entries(settings)) piece.style.setProperty(`--${name}`, String(value));
		layer.append(piece);
	}
	layer.addEventListener('animationend', ({ target, animationName }) => {
		if (animationName !== lastMove) return;
		(target as HTMLElement).remove();
		if (!layer.hasChildNodes()) layer.remove();
	});
	sky.append(layer);
	return layer;
}

let current: HTMLElement | null = null;

/** Decoration only, so Battery saver leaves it out. */
export function weather(kind: Weather) {
	if (batterySaver() || wantsLessMotion() || document.hidden) return;
	const { count, size, time, beat, sway, colors } = WEATHER[kind];
	current?.classList.add('air--gone');
	const pieces = Array.from({ length: count }, (_, at) => {
		// What is near is bigger, faster and swings wider. That gives the air its depth.
		const near = Math.random() ** 1.4;
		const mix = ([low, high]: Range) => low + near * (high - low);
		return {
			x: `${((at + Math.random()) / count) * 100}%`,
			y: `${between([-8, 42])}%`,
			size: `${mix(size)}px`,
			time: `${between(time) * (1.25 - near * 0.45)}s`,
			delay: `${between([0, 1.8])}s`,
			beat: `${between(beat)}s`,
			sway: `${mix(sway)}px`,
			drift: `${between([-4, 16])}vw`,
			turn: `${between([2.4, 6])}s`,
			axis: `${between([0.3, 1])} ${between([0.3, 1])} ${between([-0.5, 0.5])}`,
			phase: `${-between([0, 5])}s`,
			clear: 0.55 + near * 0.45,
			color: pick(colors),
		};
	});
	current = release(`air air--${kind}`, pieces, 'air-life');
}

/** Paper flies out of a thing, slows down in the air and flutters down. */
export function burst(from: Element, count: number, delay = 0) {
	if (wantsLessMotion()) return;
	const { left, top, width, height } = from.getBoundingClientRect();
	const isBig = count > 12;
	const pieces = Array.from({ length: count }, () => {
		const angle = Math.random() * Math.PI * 2;
		const reach = Math.sqrt(Math.random()) * (isBig ? 150 : 46);
		return {
			x: `${Math.cos(angle) * reach}px`,
			up: `${-Math.abs(Math.sin(angle)) * reach - (isBig ? 34 : 12)}px`,
			down: `${between(isBig ? [120, 260] : [26, 64])}px`,
			size: `${between(isBig ? [6, 11] : [4, 7])}px`,
			time: `${between(isBig ? [1.3, 2.1] : [0.6, 0.95])}s`,
			delay: `${delay + Math.random() * 50}ms`,
			turn: `${between([0.45, 1.1])}s`,
			axis: `${between([0.2, 1])} ${between([0.2, 1])} ${between([-1, 1])}`,
			round: pick(['1px', '1px', '50%']),
			color: pick(PAPER),
		};
	});
	const layer = release('burst', pieces, 'burst-life');
	Object.assign(layer.style, { left: `${left + width / 2}px`, top: `${top + height / 2}px` });
}
