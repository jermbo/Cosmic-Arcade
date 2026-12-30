// What the two views of Build draw: the base, the part in the hand, and all that the player turned on in the menu Show.
import { isThing } from '../../engine/cell.ts';
import type { MapPicture } from '../../map/map-painter.ts';
import type { ModelPicture } from '../../scene/base-scene.ts';
import { analysis } from '../../state/analysis.svelte.ts';
import { actions } from '../../state/build/actions.svelte.ts';
import { aiming } from '../../state/build/aim.svelte.ts';
import { hands } from '../../state/build/live.svelte.ts';
import { plan } from '../../state/build/plan.svelte.ts';
import { walking } from '../../state/build/walk.svelte.ts';
import { look } from '../../state/look.svelte.ts';
import { settings } from '../../state/settings.svelte.ts';
import { versions } from '../../state/versions.svelte.ts';
import { workspace } from '../../state/workspace.svelte.ts';
import { zombies } from '../../state/zombies.svelte.ts';
import { rangesOf } from '../ranges.ts';
import { mainLine } from '../route-lines.ts';

type Frame = { index: number; color: string };

export const difference = () => (workspace.showsGrowth ? versions.difference : null);
export const routeReport = () => (workspace.showsRoute ? zombies.report : null);
const ranges = () => (workspace.showsRanges ? rangesOf(hands.grid, settings.data) : []);
/** The answer is for the saved base. In the middle of a drag, it is a moment late. */
const holds = () => (workspace.showsStability ? analysis.stability?.holds : null);

/** What is new, and the blocks that must break. */
function shownFrames(): Frame[] {
	const { palette } = look;
	const changes = difference();
	const framed = (cells: number[] | undefined, color: string): Frame[] => (cells ?? []).map((index) => ({ index, color }));
	return [
		...framed(changes?.added, palette.newRoute),
		...framed(changes?.upgraded, palette.safe),
		...framed(routeReport()?.shortcut?.breaks, palette.close),
		...framed(analysis.shownSupport?.breaks, palette.falls),
	];
}

/** The part in the hand, and what a click takes. */
function handFrames(): Frame[] {
	const { palette } = look;
	const marked = aiming.marked;
	return [...[...plan.ownPlaces].map((index) => ({ index, color: palette.select })), ...(marked ? [...marked.cells.keys()].map((index) => ({ index, color: marked.look === 'erase' ? palette.falls : palette.select })) : [])];
}

function ghostCells(): ReadonlyMap<number, number> {
	const { picture } = aiming;
	return new Map(picture?.look === 'build' ? [...picture.cells].filter(([, cell]) => isThing(cell)) : []);
}

export function mapPicture(): MapPicture {
	const { cursor } = plan;
	const report = routeReport();
	const { mirror } = actions;
	return {
		grid: hands.grid,
		layer: workspace.layer,
		stage: workspace.stage,
		materials: settings.data.materials,
		palette: look.palette,
		holds: holds(),
		showsStability: workspace.showsStability,
		area: cursor && { x0: cursor.x, y0: cursor.y, x1: cursor.x, y1: cursor.y },
		ghost: { cells: ghostCells() },
		mirrorX: mirror.x,
		mirrorY: mirror.y,
		frames: [...shownFrames(), ...handFrames()],
		routes: mainLine(report),
		player: report?.goal ?? null,
		line: plan.line,
		ranges: ranges(),
	};
}

export function modelPicture(): ModelPicture {
	const report = routeReport();
	/** On foot, the whole base is there: no open level, and no figures in the way. */
	const isCut = workspace.isCut && !walking.start;
	return {
		grid: hands.grid,
		stage: workspace.stage,
		materials: settings.data.materials,
		palette: look.palette,
		top: isCut ? workspace.layer : undefined,
		layer: walking.start ? null : workspace.layer,
		showsLayerGrid: isCut,
		holds: holds(),
		showsStability: workspace.showsStability,
		paint: new Map(shownFrames().map(({ index, color }) => [index, color])),
		routes: mainLine(report),
		player: walking.start ? null : (report?.goal ?? null),
		walk: walking.start ? undefined : report?.routes[0].cells,
		ghosts: difference()?.removed.map((index) => ({ index, color: look.palette.falls })) ?? [],
		ranges: ranges(),
	};
}
