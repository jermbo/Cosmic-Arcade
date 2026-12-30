// The mouse and the fingers on the base. The camera gets what `press` does not want: see `scene/camera-input.ts`.
// A finger that drags moves the camera, so a finger builds with a tap, or with a handle.
import { areasOf, fitBox, nameOf } from '../../engine/build/recipe.ts';
import type { Fit, Recipe } from '../../engine/build/recipe.ts';
import { isOverlapping, tidy } from '../../engine/build/area.ts';
import { boxBetween, boxOf, cellOnSheet, thingsIn } from '../../engine/build/box.ts';
import { clickRecipe, dragRecipe, recipeOf, TOP } from '../../engine/build/hand.ts';
import type { Held, Target } from '../../engine/build/hand.ts';
import { moved, resized, restOf } from '../../engine/build/live.ts';
import { isDecoration, roomAround } from '../../engine/build/decoration.ts';
import { copied, reopen } from '../../engine/build/pick-up.ts';
import { choicesAt, NO_CELLS, withoutCells } from '../../engine/build/world.ts';
import type { Live } from '../../engine/build/world.ts';
import { isThing } from '../../engine/cell.ts';
import { GROUND, indexOf, LAYERS, spotOf } from '../../engine/grid.ts';
import type { Box, Grid, Spot } from '../../engine/grid.ts';
import type { Point } from '../../engine/solids.ts';
import { wrapPillar } from '../../engine/wrap.ts';
import type { Press } from '../../scene/build-stage.ts';
import { store } from '../designs.svelte.ts';
import { workspace } from '../workspace.svelte.ts';
import { zombies } from '../zombies.svelte.ts';
import { aiming, selectable, targetOf } from './aim.svelte.ts';
import type { BuildRay } from './aim.svelte.ts';
import { hand } from './hand.svelte.ts';
import { halls } from './halls.svelte.ts';
import { lines } from './lines.svelte.ts';
import { hands } from './live.svelte.ts';
import { stands } from './stands.svelte.ts';
import { walking } from './walk.svelte.ts';

/** These need no size, so they never grow with a drag. */
const ONE_CLICK = new Set<Held['kind']>(['plates', 'hall', 'stand']);
/** On a phone, a tap next to a large part finishes it. It does not start another one. */
const LARGE = new Set(['floor', 'room']);

/** A drag that makes a part, or marks an area. */
let stroke: { start: Spot; side: Point; onThing: boolean; isArea: boolean } | null = null;
let area: Box | null = null;
/** A drag that moves the live part. */
let moving: { live: Live; grab: Spot; isResting: boolean; index: number; isNew: boolean; hasMoved: boolean } | null = null;
/** The next click on what is selected takes less. */
let clicked = { live: null as number | null, depth: 0 };

const isAir = (index: number) => !isThing(hands.grid.cells[index]);
const topLevel = () => (workspace.isCut ? workspace.layer : LAYERS - 1);

// ---------- Select

function select(index: number, isAlso: boolean) {
	const isMine = hands.owns(index) && !isAlso;
	if (isMine && clicked.live !== hands.live!.id) {
		clicked = { live: hands.live!.id, depth: 0 };
		return;
	}
	const choices = choicesAt(hands.world, index);
	const depth = isMine ? Math.min(clicked.depth + 1, choices.length - 1) : 0;
	const { id, cells } = choices[depth];
	if (isAlso && hands.live) hands.pickUp([...hands.ownCells, ...cells]);
	else if (id !== null) hands.reopen(id);
	else hands.pickUp(cells);
	clicked = { live: hands.live?.id ?? null, depth };
}

let hovered: { grid: Grid; cells: Set<number> } | null = null;
/** What a click would select. The mouse stays on one block for many moves, so the last answer is kept. */
function groupAt(index: number): Set<number> {
	if (hovered?.grid !== hands.grid || !hovered.cells.has(index)) hovered = { grid: hands.grid, cells: choicesAt(hands.world, index)[0].cells };
	return hovered.cells;
}

function startMove(target: Target, index: number, isCopy: boolean) {
	const wasLive = hands.owns(index);
	if (!wasLive) select(index, false);
	if (!hands.live) return;
	if (isCopy) hands.show({ world: hands.world, live: copied(hands.live, hands.freshId) });
	const live = hands.live;
	const { x0, y0, x1, y1, z0 } = live.recipe.box;
	const { grid } = hands.now.world;
	const isResting = z0 === GROUND || (z0 > GROUND && [x0, x1].some((x) => [y0, y1].some((y) => isThing(grid.cells[indexOf(grid.size, x, y, z0 - 1)]))));
	moving = { live, grab: spotOf(grid.size, target.index), isResting, index, isNew: !wasLive || isCopy, hasMoved: false };
}

/** The part follows the pointer. When it stood on something, it goes up and down with what is under it. */
function dragMove(ray: BuildRay) {
	const { live, grab, isResting } = moving!;
	const { grid } = hands.now.world;
	const to = cellOnSheet(grid.size, ray, grab, TOP);
	if (!to) return;
	let next = moved(grid, live, to.x - grab.x, to.y - grab.y, 0);
	if (isResting) next = moved(grid, next, 0, 0, restOf(grid, next) - next.recipe.box.z0);
	moving!.hasMoved = true;
	hands.isDrawing = true;
	hands.show({ world: hands.now.world, live: { ...next, source: null } });
}

function finishMove() {
	const { hasMoved, isNew, index } = moving!;
	moving = null;
	hands.finish(hasMoved);
	if (!hasMoved && !isNew) select(index, false);
}

function markArea(box: Box) {
	const isFlat = !stroke?.onThing && (box.x0 !== box.x1 || box.y0 !== box.y1);
	area = isFlat ? { ...box, z1: topLevel() } : box;
	aiming.mark(thingsIn(hands.grid, area), hand.tool === 'erase' ? 'erase' : 'select');
}

function finishArea(box: Box) {
	const things = thingsIn(hands.grid, box);
	if (hand.tool === 'select') hands.pickUp(things);
	else erase(things);
}

function erase(cells: Iterable<number>) {
	const gone = new Set(cells);
	if (gone.size) hands.act({ world: withoutCells(hands.world, gone), live: null });
}

// ---------- Build

/** Lets a door in a wall go along with that wall, and a torch or a bed with its room. */
function hostFor(recipe: Recipe): { host: number | null; fit: Fit } {
	const { kind, box } = recipe;
	if (isDecoration(recipe)) return { host: roomAround(hands.world, box), fit: 'in' };
	if (kind !== 'door' && kind !== 'window') return { host: null, fit: 'top' };
	const { owner, built, grid } = hands.world;
	const id = owner[indexOf(grid.size, box.x0, box.y0, box.z0)];
	const found = built.get(id);
	return { host: found && ['room', 'wall'].includes(found.recipe.kind) ? id : null, fit: 'side' };
}

/** A room or a floor on the same level that this one lies over. */
function mateOf(recipe: Recipe): number | null {
	if (recipe.kind !== 'room' && recipe.kind !== 'floor') return null;
	for (const [id, part] of hands.world.built) if (part.recipe.kind === recipe.kind && part.recipe.box.z0 === recipe.box.z0 && isOverlapping(areasOf(part.recipe), areasOf(recipe))) return id;
	return null;
}

function put(recipe: Recipe) {
	const mate = mateOf(recipe);
	if (mate === null) return hands.begin(recipe, hostFor(recipe));
	const { world, live } = reopen(hands.world, mate);
	const joined = fitBox({ ...live!.recipe, areas: tidy([...areasOf(live!.recipe), ...areasOf(recipe)]) });
	hands.act({ world, live: { ...resized(world.grid, live!, joined), supports: NO_CELLS } });
	hands.note = `The ${nameOf(recipe.kind).toLowerCase()}s lie over each other, so they are one now.`;
}

function putPlates(index: number) {
	const later = Math.max(workspace.material, workspace.upgradeTo ?? 0);
	const { grid, plates } = wrapPillar(store.grid, index, workspace.material, later);
	hands.letGo();
	store.edit(grid);
	hands.note = plates ? `Added ${plates} plates.` : 'There is no room for plates here. Click a pillar that stands free.';
}

// ---------- Presses

/** True when a drag from here does something. Then the view does not turn. */
function press(ray: BuildRay, { isTouch, isShift, isAlt }: Press): boolean {
	hands.note = '';
	if (zombies.placesSpot || walking.isPlacing) return false;
	const target = targetOf(ray);
	if (!target) return false;
	const { tool, held } = hand;
	const onThing = !isAir(target.index);
	const taken = selectable(target);
	if (lines.isAdding) {
		if (!isTouch) lines.startPainting(ray);
		return !isTouch;
	}
	if (tool === 'select' && !isShift && taken !== null) {
		// A finger has to tap a part first. Then it can drag it.
		if (isTouch && !hands.owns(taken)) return false;
		startMove(target, taken, isAlt);
		return true;
	}
	if (isTouch) return false;
	if (tool === 'build' && ONE_CLICK.has(held.kind)) return false;
	if (tool === 'build' && hand.line) {
		lines.startPainting(ray);
		return true;
	}
	const isInWall = tool === 'build' && held.kind === 'window' && onThing;
	const at = (tool === 'build' || !onThing) && !isInWall ? target.next : target.index;
	if (at === null) return true;
	stroke = { start: spotOf(hands.grid.size, at), side: target.side, onThing, isArea: tool !== 'build' };
	if (tool === 'build') aiming.setDraft(clickRecipe(hands.grid, hand.now, target, false));
	else markArea(boxOf(stroke.start));
	return true;
}

function drag(ray: BuildRay, { isShift }: Press) {
	if (lines.isPainting) return lines.paint(ray, isShift);
	if (moving) return dragMove(ray);
	if (!stroke) return;
	hands.isDrawing = true;
	const { start, side } = stroke;
	const { size } = hands.grid;
	if (!stroke.isArea) {
		const next = dragRecipe(hands.grid, hand.now, start, side, ray);
		if (next) aiming.setDraft(next);
		return;
	}
	const hit = targetOf(ray);
	const end = hit && !isAir(hit.index) ? spotOf(size, hit.index) : cellOnSheet(size, ray, start, side);
	if (end) markArea(boxBetween(start, end));
}

function release(isShift = false) {
	if (lines.isPainting) return lines.finishPainting(isShift);
	hands.isDrawing = false;
	if (moving) return finishMove();
	if (!stroke) return;
	const { isArea } = stroke;
	const [made, box] = [aiming.draft, area];
	stroke = null;
	area = null;
	aiming.clear();
	if (isArea && box) finishArea(box);
	else if (made) put(made.recipe);
	else hands.letGo();
}

/** A tap of a finger, or a click that did not start a drag. */
function tap(ray: BuildRay) {
	hands.note = '';
	const target = targetOf(ray);
	if (walking.isPlacing) return target ? walking.standAt(target) : undefined;
	if (zombies.placesSpot) {
		if (target) zombies.placeSpot(target.next ?? target.index);
		return;
	}
	if (lines.isAdding) return lines.click(ray, false);
	if (!target) return hands.letGo();
	const { tool, held } = hand;
	const taken = selectable(target);
	if (tool === 'look') return;
	if (tool === 'select') return taken === null ? hands.letGo() : select(taken, false);
	if (tool === 'erase') return isAir(target.index) ? undefined : erase([target.index]);
	if (held.kind === 'plates') return isAir(target.index) ? undefined : putPlates(target.index);
	if (held.kind === 'hall') return halls.click(target.index);
	if (held.kind === 'stand') return stands.click(target);
	if (hand.line) return lines.click(ray, false);
	if (hands.live && LARGE.has(held.kind)) return hands.letGo();
	const recipe = clickRecipe(hands.grid, hand.now, target, true);
	if (recipe) put(recipe);
}

/** What is under the mouse, for a key that needs a place. */
let under: Target | null = null;

/** The mouse is here, and no button is down. */
function point(ray: BuildRay | null) {
	const target = ray && targetOf(ray);
	under = target;
	aiming.unmark();
	const { tool, held } = hand;
	if (walking.isPlacing) {
		aiming.setDraft(null);
		return walking.aimAt(target);
	}
	if (!ray || !target || (tool === 'look' && !lines.isAdding)) return aiming.setDraft(null);
	if (lines.isAdding || (tool === 'build' && hand.line)) return aiming.preview(lines.preview(ray));
	if (zombies.placesSpot) {
		aiming.setDraft(null);
		aiming.mark([target.next ?? target.index], 'select');
		return;
	}
	if (tool === 'build' && held.kind === 'hall') return halls.preview(target.index);
	if (tool === 'build' && held.kind === 'stand') return stands.preview(target);
	if (tool === 'build' && held.kind !== 'plates') {
		const isFlatPart = held.kind === 'room' || held.kind === 'floor';
		const start = isFlatPart && target.next !== null ? recipeOf(hand.now, 'floor', boxOf(spotOf(hands.grid.size, target.next))) : null;
		return aiming.preview(start ?? clickRecipe(hands.grid, hand.now, target, false));
	}
	aiming.setDraft(null);
	if (tool === 'select') {
		const index = selectable(target);
		if (index !== null && !hands.owns(index)) aiming.mark(groupAt(index), 'select');
	} else if (!isAir(target.index)) aiming.mark([target.index], tool === 'erase' ? 'erase' : 'select');
}

/** The right button without a drag: it stops the line, or takes one block out. */
function remove(ray: BuildRay) {
	if (walking.isPlacing) return walking.cancel();
	if (lines.isAdding) return lines.stopAdding();
	const target = targetOf(ray);
	if (target && !isAir(target.index)) erase([target.index]);
}

function cancel() {
	lines.cancel();
	hands.finish(false);
	hands.isDrawing = false;
	stroke = null;
	moving = null;
	area = null;
	aiming.clear();
}

/** Goes into the base on foot, at the mouse. */
export const stepIn = () => walking.stepIn(under);

export const pointer = { press, drag, release, tap, point, remove, cancel };
