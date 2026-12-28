// Building in 3D: what the finger points at, what the next tap does, and the tap itself.
import { LADDER } from '../config/blocks.ts';
import { cellOnLayer, hitOf, turnToward } from '../engine/aim.ts';
import type { Hit, Ray } from '../engine/aim.ts';
import { fittingOf, isFitting, isThing, withTurn } from '../engine/cell.ts';
import { putCells, rectBetween, rectPlaces, strokeCells } from '../engine/edit.ts';
import type { Brush } from '../engine/edit.ts';
import { airAt, indexOf, LAYERS, spotOf } from '../engine/grid.ts';
import type { Box, Spot } from '../engine/grid.ts';
import { isSticky } from '../engine/orient.ts';
import type { Aim } from '../scene/base-scene.ts';
import { store } from './designs.svelte.ts';
import { drawing } from './drawing.svelte.ts';
import { pathing } from './pathing.svelte.ts';
import { workspace } from './workspace.svelte.ts';
import { zombies } from './zombies.svelte.ts';

/** What a tap means for the tools: a cell that is there, a free cell next to it, and the side that was tapped. */
interface Target {
	/** The block or the earth under the finger. */
	index: number;
	/** Where a new block goes. Null when there is no room. */
	next: number | null;
	side: Hit['side'] | null;
}

let ray = $state.raw<Ray | null>(null);

function targetOf(line: Ray): Target | null {
	const { size } = store.grid;
	const { layer } = workspace;
	// The second corner stays on the layer of the first one. Without this, a floor could not go out over the edge.
	const isSecondCorner = workspace.corner !== null && workspace.tool !== 'select';
	if (workspace.holdsLevel || isSecondCorner) {
		const index = cellOnLayer(size, line, isSecondCorner ? workspace.corner!.z : layer);
		return index === null ? null : { index, next: index, side: null };
	}
	return hitOf(drawing.grid, line, workspace.isCut ? layer : LAYERS - 1);
}

// As text, so a mouse that moves over one block does not draw the picture again.
const targetText = $derived(JSON.stringify(ray && targetOf(ray)));
const target = $derived<Target | null>(JSON.parse(targetText));

/** A thin shape turns to the block that it goes against. */
function brushFor(side: Target['side']): Brush {
	const { brush } = workspace;
	const turn = side && turnToward(side);
	const isWallShape = isSticky(brush.cell) || (isFitting(brush.cell) && fittingOf(brush.cell) === LADDER);
	return turn === null || !isWallShape ? brush : { ...brush, cell: withTurn(brush.cell, turn) };
}

const strokeAt = (index: number, side: Target['side'], isErasing = false): Map<number, number> => {
	const { size } = store.open.grid;
	const spot = spotOf(size, index);
	return strokeCells(size, [spot], spot.z, brushFor(side), isErasing);
};

/** What the next tap does, for the picture. A started area and a selection stay in sight without a finger. */
const aim = $derived.by((): Aim | null => {
	if (workspace.placing || zombies.placesSpot) return null;
	const { tool, corner, selection, brush } = workspace;
	const { size } = store.open.grid;
	if (selection) return selecting(selection);
	if (corner) {
		const at = tool === 'select' ? target?.index : target?.next;
		const end = at === null || at === undefined ? corner : spotOf(size, at);
		if (tool === 'select') return selecting(boxBetween(corner, end));
		return { cells: strokeCells(size, rectPlaces(rectBetween(corner, end), tool === 'walls'), corner.z, brush), look: 'build' };
	}
	if (!target) return null;
	if (tool === 'erase') return { cells: strokeAt(target.index, null, true), look: 'erase' };
	if (tool === 'select' || tool === 'pick' || tool === 'wrap') return isThing(store.grid.cells[target.index]) ? { cells: new Map([[target.index, 0]]), look: 'select' } : null;
	return target.next === null || tool === 'path' ? null : { cells: strokeAt(target.next, target.side), look: 'build' };
});

function selecting(box: Box): Aim {
	const { size } = store.open.grid;
	const cells = new Map<number, number>();
	for (let z = box.z0; z <= box.z1; z++) for (const { x, y } of rectPlaces(box)) cells.set(indexOf(size, x, y, z), 0);
	return { cells, look: 'select' };
}

const boxBetween = (a: Spot, b: Spot): Box => ({ ...rectBetween(a, b), z0: Math.min(a.z, b.z), z1: Math.max(a.z, b.z) });

/** The open layer goes along with the finger, so the plan shows the same place. */
function goTo(index: number): Spot {
	const spot = spotOf(store.open.grid.size, index);
	workspace.layer = spot.z;
	return spot;
}

function tap(line: Ray) {
	const at = targetOf(line);
	if (!at) return;
	const { tool } = workspace;
	const { index, next, side } = at;
	if (zombies.placesSpot) zombies.placeSpot(next ?? index);
	else if (tool === 'erase') store.edit(putCells(store.open.grid, strokeAt(index, null, true)));
	else if (tool === 'pick') workspace.pickUp(store.open.grid.cells[index]);
	else if (tool === 'wrap') drawing.wrap(index);
	else if (tool === 'select' && !workspace.placing) tapCorner(goTo(index));
	else if (next !== null) build(next, side);
}

function build(next: number, side: Target['side']) {
	const spot = goTo(next);
	if (workspace.placing) workspace.centerPlacing(spot.x, spot.y);
	else if (workspace.tool === 'path') pathing.tap(spot);
	else if (drawing.usesArea()) tapCorner(spot);
	else store.edit(putCells(store.open.grid, strokeAt(next, side)));
}

function tapCorner(spot: Spot) {
	if (workspace.corner) drawing.finishArea(spot);
	else drawing.startArea(spot);
}

export const building = {
	get aim(): Aim | null {
		return aim;
	},
	point: (line: Ray | null) => (ray = line),
	tap,
	/** The right button of the mouse takes a block out with every tool. It drops a corner first. */
	erase(line: Ray) {
		if (workspace.corner) {
			workspace.corner = null;
			return;
		}
		const at = targetOf(line);
		if (at && isThing(store.open.grid.cells[at.index])) store.edit(putCells(store.open.grid, new Map([[at.index, airAt(store.open.grid.size, at.index)]])));
	},
};
