/** Helpers for the scenes of the rooms. Places are in units: a layer of a scene is 1000 wide. */
import type { Point } from '../ui/shapes.ts';

/** Numbers from 0 to 1 that look random, and are the same each time. */
export function dice(seed: number): () => number {
	let state = seed;
	return () => {
		state = (state * 16807) % 2147483647;
		return state / 2147483647;
	};
}

const write = (value: number) => value.toFixed(0);

/** A smooth line through points. */
export function curve(points: Point[]): string {
	const [first, ...rest] = points;
	let path = `M ${write(first[0])} ${write(first[1])}`;
	rest.forEach(([x, y], index) => {
		const next = rest[index + 1];
		const end = next ? [(x + next[0]) / 2, (y + next[1]) / 2] : [x, y];
		path += ` Q ${write(x)} ${write(y)} ${write(end[0])} ${write(end[1])}`;
	});
	return path;
}

/** Rough rock along one side, from the top to the bottom. `reach` is how far it comes in. */
export function cliff(side: 'left' | 'right', reach: number, rough: number, seed: number): string {
	const random = dice(seed);
	const points = Array.from({ length: 15 }, (_, index): Point => {
		const inward = reach + (random() - 0.5) * rough * 2;
		return [side === 'left' ? inward : 1000 - inward, index * 75 - 25];
	});
	const wall = side === 'left' ? -20 : 1020;
	return `${curve(points)} L ${wall} 1040 L ${wall} -40 Z`;
}

/** Ground along the bottom, with soft hills. `height` is up from the lower edge. */
export function ground(height: number, rough: number, seed: number): string {
	const random = dice(seed);
	const points = Array.from({ length: 10 }, (_, index): Point => [index * 120 - 40, 1000 - height + (random() - 0.5) * rough * 2]);
	return `${curve(points)} L 1040 1010 L -40 1010 Z`;
}

/** A thin blade or weed that sways up from the ground and comes to a point. */
export function blade(x: number, y: number, height: number, lean: number, width: number): string {
	const tip: Point = [x + lean, y - height];
	const bend = lean * 0.1;
	return `M ${write(x - width)} ${write(y)} Q ${write(x + bend - width)} ${write(y - height * 0.6)} ${write(tip[0])} ${write(tip[1])} Q ${write(x + bend + width)} ${write(y - height * 0.5)} ${write(x + width)} ${write(y)} Z`;
}
