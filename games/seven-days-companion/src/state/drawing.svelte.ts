// What a tap, a drag and a key do on the plan of Build. The 3D view uses the same tools, see building.svelte.ts.
import { clearLayer, copyLayerUp, cutPart, eraseBox, forEachPartCell, paint, putPart, rectBetween, rectPlaces, setMaterials } from '../engine/edit.ts';
import type { Rect } from '../engine/edit.ts';
import { indexOf, LAYERS } from '../engine/grid.ts';
import type { Box, Grid, Spot } from '../engine/grid.ts';
import type { Place } from '../map/map-camera.ts';
import { wrapPillar } from '../engine/wrap.ts';
import { store } from './designs.svelte.ts';
import { pathing } from './pathing.svelte.ts';
import { settings } from './settings.svelte.ts';
import { workspace } from './workspace.svelte.ts';
import { zombies } from './zombies.svelte.ts';

/** A stroke of the mouse that is not finished: the base as it will be. */
let draft = $state.raw<Grid | null>(null);
let last: Place | null = null;
/** Where the mouse went down. */
let first: Place | null = null;
let isErasing = false;
let hover = $state.raw<Place | null>(null);
/** The cell that the arrow keys move. */
let cursor = $state.raw<Place | null>(null);

/** What the last tap with the plate tool did. */
let wrapMessage = $state('');

const usesArea = (): boolean => workspace.tool === 'fill' || workspace.tool === 'walls' || workspace.tool === 'select';

const area = $derived.by((): Rect | null => {
	if (workspace.placing) return null;
	const end = hover ?? cursor;
	if (workspace.corner) return rectBetween(workspace.corner, end ?? workspace.corner);
	const { selection } = workspace;
	if (selection) return workspace.layer >= selection.z0 && workspace.layer <= selection.z1 ? selection : null;
	return cursor ? rectBetween(cursor, cursor) : null;
});

/** What is planned but not there yet: a part in the hand, or a path. */
const ghost = $derived.by((): { cells: ReadonlyMap<number, number>; area?: Rect } | null => {
	const { placing, tool } = workspace;
	if (tool === 'path' && pathing.plan) return { cells: pathing.plan.cells };
	if (!placing) return null;
	const cells = new Map<number, number>();
	forEachPartCell(store.open.grid.size, placing.part, placing.at, (index, cell) => cells.set(index, cell));
	const { x, y } = placing.at;
	return { cells, area: { x0: x, y0: y, x1: x + placing.part.width - 1, y1: y + placing.part.depth - 1 } };
});

/** While a piece moves, its old place is empty. */
const lifted = $derived(workspace.placing?.from ? eraseBox(store.open.grid, workspace.placing.from) : null);

/** Ends the area that starts at the corner. A selection goes over all layers between the two. */
function finishArea(end: Spot) {
	const corner = workspace.corner!;
	const rect = rectBetween(corner, end);
	workspace.corner = null;
	if (workspace.tool === 'select') {
		workspace.selection = { ...rect, z0: Math.min(corner.z, end.z), z1: Math.max(corner.z, end.z) };
		return;
	}
	store.edit(paint(store.open.grid, rectPlaces(rect, workspace.tool === 'walls'), corner.z, workspace.brush));
}

function startArea(corner: Spot) {
	workspace.selection = null;
	workspace.corner = corner;
}

/** Every cell between two points, so a fast mouse leaves no gaps. */
function placesBetween(from: Place, to: Place): Place[] {
	const steps = Math.max(Math.abs(to.x - from.x), Math.abs(to.y - from.y), 1);
	return Array.from({ length: steps }, (_, step) => ({ x: Math.round(from.x + ((to.x - from.x) * (step + 1)) / steps), y: Math.round(from.y + ((to.y - from.y) * (step + 1)) / steps) }));
}

function wrap(index: number) {
	const { material, upgradeTo } = workspace;
	const { grid, plates } = wrapPillar(store.open.grid, index, material, upgradeTo ?? material);
	wrapMessage = plates ? `Added ${plates} plates.` : 'No room for plates here. Tap a pillar that stands free.';
	store.edit(grid);
}

function tap(place: Place) {
	const { tool, layer } = workspace;
	cursor = null;
	if (zombies.placesSpot) zombies.placeSpot(indexOf(store.open.grid.size, place.x, place.y, layer));
	else if (workspace.placing) workspace.centerPlacing(place.x, place.y);
	else if (tool === 'path') pathing.tap(place);
	else if (tool === 'wrap') wrap(indexOf(store.open.grid.size, place.x, place.y, layer));
	else if (tool === 'pick') workspace.pickUp(store.open.grid.cells[indexOf(store.open.grid.size, place.x, place.y, layer)]);
	else if (usesArea()) {
		const spot = { ...place, z: layer };
		if (workspace.corner) finishArea(spot);
		else startArea(spot);
	} else store.edit(paint(store.open.grid, [place], layer, workspace.brush, tool === 'erase'));
}

/** These tools do one thing for a press and release, with no drag. */
const isTapTool = (): boolean => zombies.placesSpot || Boolean(workspace.placing) || workspace.tool === 'pick' || workspace.tool === 'wrap' || workspace.tool === 'path';

export const drawing = {
	get grid(): Grid {
		return draft ?? lifted ?? store.open.grid;
	},
	get area(): Rect | null {
		return area;
	},
	get ghost() {
		return ghost;
	},
	get cursor(): Place | null {
		return cursor;
	},

	get wrapMessage(): string {
		return wrapMessage;
	},

	tap,
	wrap,
	usesArea,
	startArea,
	finishArea,
	hover: (place: Place | null) => (hover = place),

	press(place: Place, erase: boolean) {
		cursor = null;
		last = place;
		first = place;
		if (isTapTool()) return;
		if (usesArea() && !erase) {
			// The second click of a click and click. Without a corner, this press starts the area.
			if (!workspace.corner) {
				startArea({ ...place, z: workspace.layer });
				hover = place;
			}
			return;
		}
		isErasing = erase || workspace.tool === 'erase';
		draft = paint(store.open.grid, [place], workspace.layer, workspace.brush, isErasing);
	},
	drag(place: Place) {
		hover = place;
		if (!draft || !last) {
			last = place;
			return;
		}
		draft = paint(draft, placesBetween(last, place), workspace.layer, workspace.brush, isErasing);
		last = place;
	},
	release() {
		const end = last;
		last = null;
		if (draft) {
			store.edit(draft);
			draft = null;
			return;
		}
		if (!end) return;
		if (isTapTool()) {
			// A drag with the mouse draws the first piece of a path at once.
			if (workspace.tool === 'path' && !pathing.points.length && first && (first.x !== end.x || first.y !== end.y)) tap(first);
			tap(end);
			return;
		}
		const { corner } = workspace;
		// A press and release on one cell only sets the corner. The next click ends the area.
		if (corner && (corner.x !== end.x || corner.y !== end.y)) finishArea({ ...end, z: workspace.layer });
	},

	moveCursor(dx: number, dy: number) {
		if (workspace.placing) {
			workspace.movePlacing(dx, dy);
			return;
		}
		const middle = store.open.grid.size >> 1;
		const clamp = (value: number) => Math.max(0, Math.min(store.open.grid.size - 1, value));
		hover = null;
		cursor = cursor ? { x: clamp(cursor.x + dx), y: clamp(cursor.y + dy) } : { x: middle, y: middle };
	},
	/** Enter: does what a tap on the cursor does. */
	useCursor() {
		if (workspace.placing) {
			this.putDown();
			return;
		}
		const at = cursor;
		if (!at) return;
		tap(at);
		cursor = at;
	},
	eraseCursor() {
		if (workspace.selection) this.deleteSelection();
		else if (cursor) store.edit(paint(store.open.grid, [cursor], workspace.layer, workspace.brush, true));
	},

	copyLayerUp() {
		store.edit(copyLayerUp(store.open.grid, workspace.layer));
		workspace.layer += 1;
	},
	clearLayer: () => store.edit(clearLayer(store.open.grid, workspace.layer)),

	/** Lifts the selection, to put it down somewhere else. */
	lift(isMove: boolean) {
		const box = workspace.selection;
		if (!box) return;
		workspace.startPlacing(cutPart(store.open.grid, box, 'Selection'), { x: box.x0, y: box.y0, z: box.z0 }, isMove ? box : null);
	},
	putDown() {
		const { placing } = workspace;
		if (!placing) return;
		store.edit(putPart(lifted ?? store.open.grid, placing.part, placing.at));
		// A copy stays in the hand, so it can go down more than once.
		if (placing.from) workspace.stopPlacing();
	},
	deleteSelection() {
		if (workspace.selection) store.edit(eraseBox(store.open.grid, workspace.selection));
		workspace.selection = null;
	},
	changeMaterial() {
		if (workspace.selection) store.edit(setMaterials(store.open.grid, workspace.selection, workspace.material, workspace.upgradeTo));
	},
	savePart(name: string) {
		const box = workspace.selection;
		if (!box) return;
		settings.addPart(cutPart(store.open.grid, box, name));
		workspace.selection = null;
	},
	growSelection(end: 'z0' | 'z1', by: number) {
		const box = workspace.selection;
		if (!box) return;
		const next: Box = { ...box, [end]: box[end] + by };
		if (next.z0 >= 0 && next.z1 < LAYERS && next.z0 <= next.z1) workspace.selection = next;
	},
};
