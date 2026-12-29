// The other side of the plot. A part with a mirror is one part with blocks on two or four sides.
import { indexOf, spotOf } from '../grid.ts';
import { mirrorCell } from '../orient.ts';
import { isThing } from '../cell.ts';
import type { MirrorAxis } from '../orient.ts';

/** Adds the mirror image of each cell. Where both want the same place, the first one wins. */
export function withMirrored(size: number, cells: Map<number, number>, mirror?: { x: boolean; y: boolean }): Map<number, number> {
	if (mirror?.x) addMirrored(size, cells, 'x');
	if (mirror?.y) addMirrored(size, cells, 'y');
	return cells;
}

function addMirrored(size: number, cells: Map<number, number>, axis: MirrorAxis) {
	for (const [index, cell] of [...cells]) {
		const spot = spotOf(size, index);
		const other = indexOf(size, axis === 'x' ? size - 1 - spot.x : spot.x, axis === 'y' ? size - 1 - spot.y : spot.y, spot.z);
		if (!cells.has(other)) cells.set(other, isThing(cell) ? mirrorCell(cell, axis) : cell);
	}
}
