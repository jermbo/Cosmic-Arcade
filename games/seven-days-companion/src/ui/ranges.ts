// The reach of turrets and traps, for the ones whose number the player gave.
import { FITTINGS } from '../config/blocks.ts';
import type { GameData } from '../config/blocks.ts';
import { fittingOf, isFitting } from '../engine/cell.ts';
import type { Grid } from '../engine/grid.ts';

export function rangesOf(grid: Grid, data: GameData): { index: number; reach: number }[] {
	if (!Object.values(data.ranges).some((reach) => reach > 0)) return [];
	const found: { index: number; reach: number }[] = [];
	grid.cells.forEach((cell, index) => {
		const reach = isFitting(cell) ? data.ranges[FITTINGS[fittingOf(cell)].id] : 0;
		if (reach > 0) found.push({ index, reach });
	});
	return found;
}
