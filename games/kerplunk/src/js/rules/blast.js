// The Blast: a power-up that clears a 3x3 area. Kersplat and Kerblam both have it.

const BLAST_RADIUS = 1; // 1 cell around the center: a 3x3 area

/** The filled cells in the 3x3 square around (x, y). */
export function blastArea(game, x, y) {
	return filledCellsNear(game, x, y, BLAST_RADIUS);
}

/** The filled cells at most `reach` cells from (x, y), in a square. */
export function filledCellsNear(game, x, y, reach) {
	const isNear = (index) => Math.abs(game.columnOf(index) - x) <= reach && Math.abs(game.rowOf(index) - y) <= reach;
	return [...game.grid.keys()].filter((index) => game.grid[index] && isNear(index));
}

/** Arms a Blast at (x, y). The next resolveStep clears it. Returns false when there is nothing to clear, or no Blast. */
export function useBlast(game, x, y) {
	const cells = blastArea(game, x, y);
	if (!cells.length || !game.takeFromBag('blast')) return false;
	game.pendingBlast = { x, y, cells };
	return true;
}
