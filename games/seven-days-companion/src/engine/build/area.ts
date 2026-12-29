// The ground plan of a room, a floor, a roof or a fence. It is one or more rectangles, so it can have any shape.
import { WAYS } from './lane.ts';

export interface Rect {
	x0: number;
	y0: number;
	x1: number;
	y1: number;
}
export interface Cell {
	x: number;
	y: number;
}

const contains = ({ x0, y0, x1, y1 }: Rect, x: number, y: number) => x >= x0 && x <= x1 && y >= y0 && y <= y1;
export const isOverlapping = (a: Rect[], b: Rect[]): boolean => a.some((one) => b.some((other) => one.x0 <= other.x1 && other.x0 <= one.x1 && one.y0 <= other.y1 && other.y0 <= one.y1));

export function boundsOfRects(rects: Rect[]): Rect {
	return { x0: Math.min(...rects.map(({ x0 }) => x0)), y0: Math.min(...rects.map(({ y0 }) => y0)), x1: Math.max(...rects.map(({ x1 }) => x1)), y1: Math.max(...rects.map(({ y1 }) => y1)) };
}

/** Takes out the rectangles that others cover. */
export const tidy = (rects: Rect[]): Rect[] => rects.filter((one, at) => !rects.some((other, index) => index !== at && contains(other, one.x0, one.y0) && contains(other, one.x1, one.y1) && (index < at || !(contains(one, other.x0, other.y0) && contains(one, other.x1, other.y1)))));

const keyOf = (x: number, y: number) => y * 1000 + x;

/** The cells inside, and what is next to each of them. */
export class Plan {
	private readonly inside = new Set<number>();

	constructor(cells: Iterable<Cell>) {
		for (const { x, y } of cells) this.inside.add(keyOf(x, y));
	}

	static of(rects: Rect[]): Plan {
		return new Plan(rects.flatMap(({ x0, y0, x1, y1 }) => Array.from({ length: (x1 - x0 + 1) * (y1 - y0 + 1) }, (_, at) => ({ x: x0 + (at % (x1 - x0 + 1)), y: y0 + Math.floor(at / (x1 - x0 + 1)) }))));
	}

	has = (x: number, y: number): boolean => this.inside.has(keyOf(x, y));

	get cells(): Cell[] {
		return [...this.inside].map((key) => ({ x: key % 1000, y: Math.floor(key / 1000) }));
	}

	/** The sides (0 to 3) with nothing next to them. */
	openSides = ({ x, y }: Cell): number[] => [0, 1, 2, 3].filter((side) => !this.has(x + WAYS[side][0], y + WAYS[side][1]));

	/** The corners with nothing: 0 is between front and right, and then turned to the right. */
	openCorners = ({ x, y }: Cell): number[] => [[1, 1], [-1, 1], [-1, -1], [1, -1]].flatMap(([dx, dy], corner) => (this.has(x + dx, y + dy) ? [] : [corner]));

	isRim = (cell: Cell): boolean => this.openSides(cell).length > 0 || this.openCorners(cell).length > 0;

	/** The same plan without its rim. */
	inner = (): Plan => new Plan(this.cells.filter((cell) => !this.isRim(cell)));
}

/** The corner between two sides next to each other, or null for two sides that are opposite. */
export function cornerOf([a, b]: number[]): number | null {
	const both = [a, b].sort().join('');
	return { '12': 0, '23': 1, '03': 2, '01': 3 }[both] ?? null;
}

/** Any set of cells as a few rectangles. */
export function rectsOf(cells: Cell[]): Rect[] {
	const plan = new Plan(cells);
	const rects: Rect[] = [];
	for (const { x, y } of [...cells].sort((a, b) => a.y - b.y || a.x - b.x)) {
		if (plan.has(x - 1, y)) continue;
		let end = x;
		while (plan.has(end + 1, y)) end++;
		const above = rects.find((rect) => rect.x0 === x && rect.x1 === end && rect.y1 === y - 1);
		if (above) above.y1 = y;
		else rects.push({ x0: x, x1: end, y0: y, y1: y });
	}
	return rects;
}
