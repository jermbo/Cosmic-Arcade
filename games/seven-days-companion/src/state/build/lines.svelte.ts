// Ramps and walls as painted lines: start one, add pieces to it, and move its bends.
// Two things never mix: a line gets longer only while the player adds to it, and its bends move only while they do not.
import { cellOnSheet } from '../../engine/build/box.ts';
import { connected, goalsAt } from '../../engine/build/connect.ts';
import type { Goal } from '../../engine/build/connect.ts';
import { lineRecipe, TOP } from '../../engine/build/hand.ts';
import { liftBend, moveBend } from '../../engine/build/lane.ts';
import type { Bend } from '../../engine/build/lane.ts';
import { fitBox, hasPlan, laneOf } from '../../engine/build/recipe.ts';
import type { Recipe } from '../../engine/build/recipe.ts';
import { NextStroke, Stroke } from '../../engine/build/stroke.ts';
import { isOnlyStart } from '../../engine/build/world.ts';
import type { Live } from '../../engine/build/world.ts';
import { isThing } from '../../engine/cell.ts';
import { GROUND, spotOf } from '../../engine/grid.ts';
import type { Grid, Spot } from '../../engine/grid.ts';
import { aiming, hitUnder, targetOf } from './aim.svelte.ts';
import type { BuildRay } from './aim.svelte.ts';
import { hand } from './hand.svelte.ts';
import { hands } from './live.svelte.ts';

export const NO_WAY = 'There is no room for a ramp to this place.';
const NO_NEED = 'This door is on the ground. It needs no ramp.';
const WILL_CONNECT = 'Let go, and the ramp goes to this place.';

interface Line {
	recipe: Recipe;
	host: number | null;
}

/** Set while each click adds a piece. It ends when the player takes another part. */
let addingIn = $state<string | null>(null);
/** The bend with the arrow. Without it, that is the last one. */
let chosen = $state.raw<{ session: string; at: number } | null>(null);
/** A line that the hand draws. With `live`, it goes on from the end of the live line. */
let painting: { stroke: Stroke | NextStroke; sheet: Spot; kind: 'ramp' | 'wall'; style: string; live: Live | null; host: number | null; start: BuildRay } | null = null;
let bending: { live: Live; at: number; sheet: Spot } | null = null;
let lifting: Live | null = null;

/** The live line, when it can get longer. One that arrives at a building is done. */
const openLine = $derived(hands.live?.recipe.points && !hands.live.recipe.link && hands.live.recipe.kind !== 'hall' ? hands.live : null);
const isAdding = $derived(openLine !== null && addingIn === hands.session);

/** The bends that the player can take. A piece that found its own way has none, and a hallway always finds its own way. */
const bends = $derived.by((): Bend[] => {
	const { points, link, sketch, kind } = hands.live?.recipe ?? {};
	return points && kind !== 'hall' ? (link ? (sketch ?? [points[0]]) : points) : [];
});
const bendAt = $derived(Math.min(chosen?.session === hands.session ? chosen.at : Infinity, bends.length - 1));

// ---------- A ramp that goes to a building

/** The room, floor or wall that a block belongs to, also when it is a door or a fence of it. */
function hostAt(index: number): number | null {
	const { owner, built } = hands.world;
	const part = built.get(owner[index]);
	if (!part) return null;
	return part.host ?? (hasPlan(part.recipe.kind) || part.recipe.kind === 'wall' ? owner[index] : null);
}

function goalUnder(ray: BuildRay, grid: Grid): { goals: Goal[]; host: number | null } | null {
	const hit = hitUnder(ray, grid);
	if (!hit || !isThing(grid.cells[hit.index])) return null;
	const goals = goalsAt(grid, hit.index, hit.side);
	return goals.length ? { goals, host: hostAt(hit.index) } : null;
}

/** The last answer, because a mouse stays on one wall for many moves. */
let lastConnection: { key: string; grid: Grid; recipe: Recipe | null } | null = null;
function connection(grid: Grid, recipe: Recipe, goals: Goal[], sketch?: Bend[], isFixed = true): Recipe | null {
	const key = JSON.stringify([recipe, goals, sketch, isFixed]);
	if (lastConnection?.key !== key || lastConnection.grid !== grid) {
		const found = connected(grid, recipe, goals, sketch, isFixed);
		lastConnection = { key, grid, recipe: found && fitBox(found) };
	}
	return lastConnection.recipe;
}

// ---------- Clicks

const isWallLine = ({ kind }: Pick<Recipe, 'kind'>) => kind === 'wall';

/** The live line with one more piece, to where the pointer is. */
function longer(live: Live, ray: BuildRay, isFlat: boolean): Line | null {
	const { recipe } = live;
	const { grid } = hands.now.world;
	const end = recipe.points!.at(-1)!;
	const goal = isWallLine(recipe) ? null : goalUnder(ray, grid);
	if (goal) {
		const found = connection(grid, recipe, goal.goals, recipe.points);
		if (!found) hands.note = NO_WAY;
		return found && { recipe: found, host: goal.host };
	}
	const cell = cellOnSheet(grid.size, ray, end, TOP);
	if (!cell || (cell.x === end.x && cell.y === end.y)) return null;
	const stroke = new NextStroke(grid.size, laneOf(recipe));
	stroke.moveTo(cell, isWallLine(recipe) || isFlat ? 0 : hand.slope);
	return { recipe: fitBox({ ...recipe, points: stroke.bends() }), host: null };
}

/** The first point of a new line. On a building, it is the whole ramp to that place. */
function firstPoint(ray: BuildRay): Line | null {
	const { kind, style } = hand.line!;
	const goal = kind === 'ramp' ? goalUnder(ray, hands.grid) : null;
	if (goal) {
		if (goal.goals.every(({ z }) => z <= GROUND)) {
			hands.note = NO_NEED;
			return null;
		}
		const found = connection(hands.grid, lineRecipe(hand.now, 'ramp', style, [{ x: 0, y: 0, z: GROUND }]), goal.goals);
		if (!found) hands.note = NO_WAY;
		return found && { recipe: found, host: goal.host };
	}
	const target = targetOf(ray);
	if (!target || target.next === null) return null;
	return { recipe: lineRecipe(hand.now, kind, style, [spotOf(hands.grid.size, target.next)]), host: null };
}

function put({ recipe, host }: Line, live: Live | null) {
	chosen = null;
	if (live) hands.act({ world: hands.resting.world, live: { ...live, recipe, host, fit: 'way', source: null } });
	else hands.begin(recipe, { host, fit: 'way' });
}

/** The next line climbs again, also when the last piece was flat. A flat line on the ground would build nothing. */
function endLine() {
	addingIn = null;
	hand.slope = 1;
}

function stopAdding() {
	endLine();
	aiming.clear();
	if (hands.live && isOnlyStart(hands.live.recipe)) hands.letGo();
}

/** A click with a line in the hand. It never makes a line longer when the player does not add to it. */
function click(ray: BuildRay, isFlat: boolean) {
	hands.note = '';
	if (openLine && isAdding) {
		const line = longer(openLine, ray, isFlat);
		if (line) put(line, openLine);
		// A second click on the end says that the line is done.
		else if (!hands.note) stopAdding();
		return;
	}
	if (hands.live) return hands.letGo();
	const line = firstPoint(ray);
	if (!line) return;
	put(line, null);
	addingIn = line.recipe.link ? null : hands.session;
}

/** What the next click makes. Null when it makes nothing, so a finished line gets no ghost piece. */
function preview(ray: BuildRay): Recipe | null {
	const before = hands.note;
	const line = openLine && isAdding ? longer(openLine, ray, false) : hands.live ? null : firstPoint(ray);
	hands.note = before;
	return line?.recipe ?? null;
}

// ---------- A drag that paints

function startPainting(start: BuildRay) {
	if (openLine && isAdding) return startNextPiece(start);
	const target = targetOf(start);
	if (!target || !hand.line) return;
	const { kind, style } = hand.line;
	const sheet = spotOf(hands.grid.size, target.next ?? target.index);
	const isWall = kind === 'wall';
	painting = { stroke: new Stroke(sheet, { width: isWall ? 1 : hand.rampWidth, style, turn: hand.now.turn }, isWall ? 0 : hand.slope), sheet, kind, style, live: null, host: null, start };
}

/** The hand takes the green plus. */
function startNextPiece(start: BuildRay) {
	if (!openLine) return;
	const { recipe } = openLine;
	painting = { stroke: new NextStroke(hands.grid.size, laneOf(recipe)), sheet: recipe.points!.at(-1)!, kind: recipe.kind as 'ramp' | 'wall', style: recipe.style, live: openLine, host: null, start };
}

/** The line follows the hand over a flat sheet, as if the player draws on the ground. Over a building, a ramp goes to it. */
function paint(ray: BuildRay, isFlat: boolean) {
	if (!painting) return;
	const { stroke, sheet, kind, style, live } = painting;
	hands.isDrawing = true;
	hands.note = '';
	const base = live?.recipe ?? lineRecipe(hand.now, kind, style, [sheet]);
	const grid = live ? hands.now.world.grid : hands.grid;
	const goal = kind === 'ramp' ? goalUnder(ray, grid) : null;
	let recipe: Recipe | null = null;
	painting.host = null;
	if (goal) {
		recipe = connection(grid, base, goal.goals, stroke.bends(), false);
		hands.note = recipe ? WILL_CONNECT : NO_WAY;
		if (recipe) painting.host = goal.host;
	} else {
		const cell = cellOnSheet(grid.size, ray, sheet, TOP);
		if (!cell) return;
		stroke.moveTo(cell, kind === 'wall' || isFlat ? 0 : hand.slope);
	}
	recipe ??= fitBox({ ...base, points: stroke.bends() });
	if (live) hands.show({ world: hands.now.world, live: { ...live, recipe, host: painting.host, fit: 'way', supports: hands.live!.supports, source: null } });
	else aiming.setDraft(recipe);
}

function finishPainting(isFlat: boolean) {
	if (!painting) return;
	const { live, host, start } = painting;
	const [hasDrawn, made] = [hands.isDrawing, aiming.draft];
	painting = null;
	hands.isDrawing = false;
	aiming.clear();
	if (!hasDrawn) return click(start, isFlat);
	hands.note = '';
	endLine();
	chosen = null;
	if (live) hands.finish(true);
	else if (made) put({ recipe: made.recipe, host }, null);
}

// ---------- The bends of a line

/** The live line with other bends. When it arrives somewhere, the last piece is found again. */
export function withBends(live: Live, points: Bend[]): Live {
	const { recipe } = live;
	if (!recipe.link) return { ...live, recipe: fitBox({ ...recipe, points }), source: null };
	// With nothing drawn and the start in place, a wider or a gentle ramp can start where it fits best.
	const [start] = recipe.points!;
	const isFree = !recipe.sketch && points[0].x === start.x && points[0].y === start.y;
	const next = connected(hands.now.world.grid, recipe, [recipe.link], isFree ? undefined : points);
	hands.note = next ? '' : NO_WAY;
	return next ? { ...live, recipe: fitBox(next), source: null } : live;
}

const ownBends = ({ link, sketch, points }: Recipe): Bend[] => (link ? (sketch ?? [points![0]]) : points!);

function takeBend(at: number) {
	const { live } = hands;
	if (live && bends[at]) bending = { live, at, sheet: bends[at] };
}

function dragBend(ray: BuildRay) {
	if (!bending) return;
	const { live, at, sheet } = bending;
	const { size } = hands.grid;
	const cell = cellOnSheet(size, ray, sheet, TOP);
	if (!cell) return;
	const next = moveBend(size, { ...laneOf(live.recipe), points: ownBends(live.recipe), endsFlat: false }, at, cell.x - sheet.x, cell.y - sheet.y);
	if (!next) return;
	hands.isDrawing = true;
	chosen = { session: hands.session, at };
	hands.show({ world: hands.now.world, live: { ...withBends(live, next.points), supports: hands.live!.supports } });
}

function dropBend(hasMoved: boolean, at: number) {
	if (bending) hands.finish(hasMoved && hands.isDrawing);
	bending = null;
	hands.isDrawing = false;
	chosen = { session: hands.session, at };
}

/** A bend, and all that comes after it, goes up or down. */
export function lifted(live: Live, by: number): Live {
	return withBends(live, liftBend(hands.grid.size, { ...laneOf(live.recipe), points: ownBends(live.recipe), endsFlat: false }, bendAt, by).points);
}

function pullBend(by: number, isDone: boolean) {
	if (!hands.live) return;
	lifting ??= hands.live;
	hands.show({ world: hands.now.world, live: { ...lifted(lifting, by), supports: hands.live.supports } });
	if (!isDone) return;
	lifting = null;
	hands.finish(by !== 0);
}

export const lines = {
	/** True while each click adds a piece to the live line. */
	get isAdding(): boolean {
		return isAdding;
	},
	/** True when the live line can get longer. */
	get canAdd(): boolean {
		return openLine !== null;
	},
	startAdding() {
		if (!openLine) return;
		addingIn = hands.session;
		hands.note = '';
	},
	stopAdding,
	get bends(): Bend[] {
		return bends;
	},
	/** The place in `bends` of the bend with the arrow. */
	get bendAt(): number {
		return bendAt;
	},
	get isPainting(): boolean {
		return painting !== null;
	},

	click,
	preview,
	startPainting,
	startNextPiece,
	paint,
	finishPainting,
	/** The green plus without a drag: from now on, each click adds a piece. */
	dropPlus(hasMoved: boolean) {
		if (hasMoved) return finishPainting(false);
		painting = null;
		this.startAdding();
	},
	takeBend,
	dragBend,
	dropBend,
	pullBend,
	cancel() {
		painting = null;
		bending = null;
		lifting = null;
	},
};
