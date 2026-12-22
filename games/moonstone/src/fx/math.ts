/** Small helpers for the effects. */
import { columnOf, rowOf } from '../core/grid.ts';

export interface Place {
	x: number;
	y: number;
}

/** The middle of a cell of the board, in cells. */
export const centerOf = (cell: number): Place => ({ x: columnOf(cell) + 0.5, y: rowOf(cell) + 0.5 });
export const between = (low: number, high: number) => low + (high - low) * Math.random();
export const pick = <Item>(items: readonly Item[]): Item => items[Math.floor(Math.random() * items.length)];
/** 1 at the start of a life, 0 at its end. */
export const fade = (age: number, life: number) => Math.max(0, 1 - age / life);
/** Fast at the start, slow at the end. */
export const easeOut = (part: number) => 1 - (1 - Math.min(1, part)) ** 3;
/** 0 before `from`, 1 after `to`, and smooth in between. */
export function smooth(from: number, to: number, value: number) {
	const part = Math.max(0, Math.min(1, (value - from) / (to - from)));
	return part * part * (3 - 2 * part);
}
