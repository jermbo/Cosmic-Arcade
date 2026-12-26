// A short breath of the season: petals, warm dust in the sun, leaves or snow. Fireflies come out when it gets dark.
import type { Season } from '../core/types.ts';
import { wantsLessMotion } from './less-motion.ts';
import { addToSky, flyAway } from './sky.ts';

type Weather = Season | 'fireflies';
/** A tiny picture: a and b are the two colors. */
type Piece = { rows: string[]; colors: [string, string][]; count: number; rises?: boolean; sway: number; turn: number; glows?: boolean };

const PIXEL = 3;
const PIECES: Record<Weather, Piece> = {
	spring: { rows: ['.aa.', 'aaab', 'aabb', '.bb.'], colors: [['#ffc9d8', '#f08fb0'], ['#fff0f4', '#f3a9b8']], count: 26, sway: 46, turn: 200 },
	summer: { rows: ['a'], colors: [['#fff3b0', ''], ['#ffd95e', '']], count: 24, rises: true, sway: 26, turn: 0, glows: true },
	fall: { rows: ['..aa.', '.aaaa', 'aaabb', '.aab.', 'b....'], colors: [['#f08a34', '#b8501f'], ['#e9b949', '#b67a22'], ['#c9463a', '#8c2a26']], count: 22, sway: 64, turn: 340 },
	winter: { rows: ['.a.', 'aaa', '.a.'], colors: [['#ffffff', ''], ['#dff0ff', '']], count: 34, sway: 22, turn: 90 },
	fireflies: { rows: ['a'], colors: [['#f7ffa0', ''], ['#d8f56a', '']], count: 14, rises: true, sway: 52, turn: 0, glows: true },
};

const between = (low: number, high: number) => low + Math.random() * (high - low);

export function weather(kind: Weather) {
	if (wantsLessMotion() || document.hidden) return;
	const { innerWidth: width, innerHeight: height } = window;
	const piece = PIECES[kind];
	for (let at = 0; at < piece.count; at++) {
		const drawing = draw(piece, piece.colors[at % piece.colors.length]);
		// Some are near and some are far.
		const near = between(0.7, 1.5);
		const size = piece.rows[0].length * PIXEL;
		const start = piece.rises ? between(0.45, 1) * height : -20;
		addToSky(drawing, { left: ((at + Math.random()) / piece.count) * width, top: start, width: size, height: size });
		const distance = piece.rises ? -between(0.2, 0.4) * height : height * between(0.55, 1.05);
		const [sway, turn] = [piece.sway * near * (at % 2 ? 1 : -1), piece.turn * near];
		const step = (part: number, side: number, opacity: number): Keyframe => ({ transform: `translate(${side * sway}px, ${distance * part}px) rotate(${turn * part}deg) scale(${near})`, opacity, easing: 'ease-in-out' });
		flyAway(drawing, [step(0, 0, 0), step(0.18, 0.8, 1), step(0.42, -0.5, piece.glows ? 0.35 : 1), step(0.7, 0.9, 1), step(1, 0.1, 0)], { duration: between(1700, 2900), delay: between(0, 420), fill: 'both' });
	}
}

function draw({ rows, glows }: Piece, [first, second]: [string, string]): SVGElement {
	const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
	svg.setAttribute('viewBox', `0 0 ${rows[0].length} ${rows.length}`);
	svg.setAttribute('shape-rendering', 'crispEdges');
	if (glows) svg.style.boxShadow = `0 0 6px 2px ${first}88`;
	for (const [letter, color] of [['a', first], ['b', second]]) {
		const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
		path.setAttribute('fill', color);
		path.setAttribute('d', rows.flatMap((row, y) => [...row].map((cell, x) => (cell === letter ? `M${x} ${y}h1v1h-1z` : ''))).join(''));
		svg.append(path);
	}
	return svg;
}
