// How a base grows from one horde to the next: what is new, what gets stronger and what goes away.
import { DUG, firstMaterial, isBlock, isFitting, isThing, fittingOf, lastMaterial, shapeOf, tiltOf, turnOf, withMaterials } from './cell.ts';
import { copyGrid } from './grid.ts';
import type { Grid } from './grid.ts';

export interface Growth {
	added: number[];
	upgraded: number[];
	removed: number[];
	/** The earth that is dug out now. */
	dug: number[];
}

/** The base when all of its upgrades are done. The next horde starts from this. */
export function finished(grid: Grid): Grid {
	const next = copyGrid(grid);
	next.cells.forEach((cell, index) => {
		if (isBlock(cell) && firstMaterial(cell) !== lastMaterial(cell)) next.cells[index] = withMaterials(cell, lastMaterial(cell), lastMaterial(cell));
	});
	return next;
}

/** True when the thing that stands there can stay. A block can get stronger in its place, but not weaker. */
export function isSameKind(before: number, now: number): boolean {
	if (isFitting(now)) return isFitting(before) && fittingOf(before) === fittingOf(now) && turnOf(before) === turnOf(now);
	return isBlock(now) && isBlock(before) && shapeOf(before) === shapeOf(now) && turnOf(before) === turnOf(now) && tiltOf(before) === tiltOf(now) && lastMaterial(before) <= lastMaterial(now);
}

export function growthOf(before: Grid, now: Grid): Growth {
	const growth: Growth = { added: [], upgraded: [], removed: [], dug: [] };
	now.cells.forEach((cell, index) => {
		const old = before.cells[index];
		if (cell === old) return;
		if (cell === DUG && !isThing(old)) growth.dug.push(index);
		else if (!isThing(cell)) {
			if (isThing(old)) growth.removed.push(index);
		} else if (!isSameKind(old, cell)) growth.added.push(index);
		else if (isBlock(cell) && lastMaterial(cell) > lastMaterial(old)) growth.upgraded.push(index);
	});
	return growth;
}
