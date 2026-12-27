// The routes as lines for the plan and the 3D view.
import { trapsOn } from '../engine/spots.ts';
import type { Grid } from '../engine/grid.ts';
import type { GameData } from '../config/blocks.ts';
import type { RouteReport } from '../engine/routes.ts';
import type { RouteLine } from '../map/map-painter.ts';
import { FITTINGS } from '../config/blocks.ts';
import { count } from './words.ts';

/** Cuts a route into the parts that the player sees and the parts that they do not. Steps to a hidden cell get no line. */
export function linesBySight(cells: number[], seen: ReadonlySet<number>, isHidden: (index: number) => boolean = () => false): RouteLine[] {
	const lines: RouteLine[] = [];
	for (let at = 1; at < cells.length; at++) {
		if (isHidden(cells[at])) continue;
		const look = seen.has(cells[at]) || seen.has(cells[at - 1]) ? 'main' : 'blind';
		const last = lines.at(-1);
		if (last?.look === look && last.cells.at(-1) === cells[at - 1]) last.cells.push(cells[at]);
		else lines.push({ look, cells: [cells[at - 1], cells[at]] });
	}
	return lines;
}

export const mainLine = (report: RouteReport | null): RouteLine[] => (report ? [{ cells: report.routes[0].cells, look: 'main' }] : []);

export function trapsText(grid: Grid, route: number[], data: GameData): string {
	return trapsOn(grid, route, data).map(({ kind, traps, steps }) => `${count(traps, FITTINGS[kind].name.toLowerCase(), FITTINGS[kind].plural)} on ${count(steps, 'step')}`).join(', ');
}

/** When the open route may get this much longer or less, the maze is at its limit. */
export const TIGHT = 8;
export const spareText = (spare: number): string => (spare < 1 ? 'no steps to spare' : `${count(Math.floor(spare), 'step')} to spare`);
