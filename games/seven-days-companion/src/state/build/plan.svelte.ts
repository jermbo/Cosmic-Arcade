// The flat plan of Build. It looks straight down on the open level, and does the same as the 3D view.
import { indexOf, isInside, LAYERS, spotOf } from '../../engine/grid.ts';
import { WAYS } from '../../engine/build/lane.ts';
import type { Place } from '../../map/map-camera.ts';
import type { Keys, MapHandlers } from '../../map/map-input.ts';
import { workspace } from '../workspace.svelte.ts';
import type { BuildRay } from './aim.svelte.ts';
import { holding } from './handles.svelte.ts';
import { lines } from './lines.svelte.ts';
import { hands } from './live.svelte.ts';
import { pointer } from './pointer.svelte.ts';

/** How far the plus is from the end of a line, in blocks. */
const PLUS_GAP = 2;

/** What the mouse has: a bend, the plus, or the plan itself. */
let taken: { kind: 'bend'; at: number } | { kind: 'plus' } | { kind: 'plan' } | null = null;
let start: Place | null = null;
let hasMoved = false;
/** The cell that the arrow keys move. */
let cursor = $state.raw<Place | null>(null);

const isSamePlace = (a: Place, b: Place) => a.x === b.x && a.y === b.y;
const rayTo = ({ x, y }: Place): BuildRay => ({ from: [x + 0.5, y + 0.5, LAYERS + 1], way: [0, 0, -1], level: workspace.layer });

const plus = $derived.by((): Place | null => {
	const at = holding.handles?.plus;
	if (!at) return null;
	const [dx, dy] = WAYS[at.way];
	const place = { x: at.from.x + dx * PLUS_GAP, y: at.from.y + dy * PLUS_GAP };
	return isInside(hands.grid.size, place.x, place.y) ? place : null;
});

const line = $derived.by(() => {
	const { handles } = holding;
	return handles?.bends.length ? { bends: handles.bends, chosen: lines.bendAt, plus, isAdding: handles.isAdding } : null;
});

function handleAt(place: Place): typeof taken {
	if (!line || line.isAdding) return null;
	if (plus && isSamePlace(plus, place)) return { kind: 'plus' };
	const at = line.bends.findLastIndex((bend) => isSamePlace(bend, place));
	return at < 0 ? null : { kind: 'bend', at };
}

function press(place: Place, isErasing: boolean, { isShift, isAlt }: Keys) {
	cursor = null;
	start = place;
	hasMoved = false;
	if (isErasing) return pointer.remove(rayTo(place));
	taken = handleAt(place) ?? { kind: 'plan' };
	if (taken.kind === 'bend') lines.takeBend(taken.at);
	else if (taken.kind === 'plus') lines.startNextPiece(rayTo(place));
	else if (!pointer.press(rayTo(place), { isTouch: false, isShift, isAlt })) {
		pointer.tap(rayTo(place));
		taken = null;
	}
}

function drag(place: Place, { isShift, isAlt }: Keys) {
	// The mouse can shake inside one cell. That is still a click.
	if (!taken || (!hasMoved && start && isSamePlace(place, start))) return;
	hasMoved = true;
	const ray = rayTo(place);
	if (taken.kind === 'bend') lines.dragBend(ray);
	else if (taken.kind === 'plus') lines.paint(ray, isShift);
	else pointer.drag(ray, { isTouch: false, isShift, isAlt });
}

function release() {
	const had = taken;
	taken = null;
	if (had?.kind === 'bend') lines.dropBend(hasMoved, had.at);
	else if (had?.kind === 'plus') lines.dropPlus(hasMoved);
	else if (had) pointer.release();
}

/** A tap of a finger. */
function tap(place: Place) {
	cursor = null;
	const handle = handleAt(place);
	if (handle?.kind === 'plus') lines.startAdding();
	else if (handle?.kind === 'bend') lines.dropBend(false, handle.at);
	else pointer.tap(rayTo(place));
}

export const plan = {
	draw: { press, drag, release } satisfies Pick<MapHandlers, 'press' | 'drag' | 'release'>,
	tap,
	hover: (place: Place | null) => pointer.point(place && rayTo(place)),
	get line() {
		return line;
	},
	get cursor(): Place | null {
		return cursor;
	},
	/** The live part on the open level. */
	get ownPlaces(): Set<number> {
		const { size } = hands.grid;
		return new Set(hands.ownCells.filter((index) => spotOf(size, index).z === workspace.layer));
	},
	moveCursor(dx: number, dy: number) {
		const { size } = hands.grid;
		const keep = (value: number) => Math.max(0, Math.min(size - 1, value));
		cursor = cursor ? { x: keep(cursor.x + dx), y: keep(cursor.y + dy) } : { x: size >> 1, y: size >> 1 };
		this.hover(cursor);
	},
	/** Enter does what a click on the cursor does. */
	useCursor() {
		if (!cursor) return;
		const at = cursor;
		pointer.tap(rayTo(at));
		cursor = at;
	},
	eraseCursor() {
		if (cursor) pointer.remove(rayTo(cursor));
	},
	dropCursor: () => (cursor = null),
	indexOfCursor: (): number | null => (cursor ? indexOf(hands.grid.size, cursor.x, cursor.y, workspace.layer) : null),
};
