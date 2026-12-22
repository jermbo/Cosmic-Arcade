// A fixed set of shapes for one game.
// (Kersplat uses shape-list.js, because the shape lab can change their list.)

import { parseArt } from './shape-list.js';

/**
 * Makes a set from a list of { weight, art }.
 * pick(roll) gives a shape, for a roll from 0 up to 1. pickWhere(roll, canUse) picks from the shapes
 * where canUse(cells) is true, or gives null when there is none.
 */
export function makeShapeSet(list) {
	const shapes = list.map(({ weight, art }) => ({ weight, cells: parseArt(art) }));
	return {
		shapes,
		pick: (roll) => pickByWeight(shapes, roll),
		pickWhere: (roll, canUse) => pickByWeight(shapes.filter((shape) => canUse(shape.cells)), roll),
	};
}

function pickByWeight(shapes, roll) {
	if (!shapes.length) return null;
	let left = roll * shapes.reduce((sum, shape) => sum + shape.weight, 0);
	return (shapes.find((shape) => (left -= shape.weight) < 0) ?? shapes[shapes.length - 1]).cells;
}

/** True when both lists cover the same places. */
export function isSameShape(cellsA, cellsB) {
	const places = new Set(cellsA.map((cell) => `${cell.dx},${cell.dy}`));
	return cellsA.length === cellsB.length && cellsB.every((cell) => places.has(`${cell.dx},${cell.dy}`));
}
