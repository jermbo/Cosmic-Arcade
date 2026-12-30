// What the buttons and the keys do: with the live part when there is one, or else with what is in the hand.
import { FITTINGS } from '../../config/blocks.ts';
import { sizeOf } from '../../engine/build/box.ts';
import type { Face } from '../../engine/build/box.ts';
import { pullPart, withMaterial } from '../../engine/build/change.ts';
import type { Held } from '../../engine/build/hand.ts';
import type { Rise } from '../../engine/build/lane.ts';
import { hallBetween } from '../../engine/build/hall.ts';
import { moved, onStilts, resized, stiltsOf, turned } from '../../engine/build/live.ts';
import { copied } from '../../engine/build/pick-up.ts';
import { fitBox, nameOf, sizeText } from '../../engine/build/recipe.ts';
import type { Kind, Recipe } from '../../engine/build/recipe.ts';
import { isOnlyStart, NO_CELLS } from '../../engine/build/world.ts';
import type { Live } from '../../engine/build/world.ts';
import { EMPTY, firstMaterial, fittingOf, isBlock, isFitting, isThing, lastMaterial } from '../../engine/cell.ts';
import { cutPart } from '../../engine/edit.ts';
import { boundsOf, GROUND, LAYERS } from '../../engine/grid.ts';
import type { PathEdge } from '../../engine/path.ts';
import { settings } from '../settings.svelte.ts';
import { workspace } from '../workspace.svelte.ts';
import { aiming } from './aim.svelte.ts';
import { hand } from './hand.svelte.ts';
import type { Tool } from './hand.svelte.ts';
import { halls, NO_HALL } from './halls.svelte.ts';
import { lifted, lines, withBends } from './lines.svelte.ts';
import { hands } from './live.svelte.ts';

/** The live part when an arrow was taken. */
let pulled: Live | null = null;

const liveKind = $derived(hands.live?.recipe.kind ?? null);
/** The part that the options are about: the live one, or the one in the hand. */
const subject = $derived<Kind | null>(liveKind ?? (['earth', 'plates', 'saved'].includes(hand.held.kind) ? null : (hand.held.kind as Kind)));

const editRecipe = (edit: (recipe: Recipe) => Recipe) => hands.change((live) => ({ ...live, recipe: edit(live.recipe) }));
const editRamp = (edit: Partial<Recipe>) => liveKind === 'ramp' && hands.change((live) => withBends({ ...live, recipe: { ...live.recipe, ...edit } }, lines.bends));

/** The same hallway in another width. It finds its way between the two rooms again. */
function editHallWidth(width: number) {
	const { live, now } = hands;
	const [start, end] = [live?.from, live?.host].map((id) => (id ? now.world.built.get(id)?.recipe : undefined));
	const next = live && start && end ? hallBetween(now.world.grid, start, end, { ...live.recipe, width }) : null;
	if (next) editRecipe(() => next);
	else hands.note = NO_HALL;
}

const pillarText = (supports: ReadonlyMap<number, number>, size: number): string => {
	const pillars = new Set([...supports.keys()].map((index) => index % size ** 2)).size;
	return pillars ? `+ ${pillars} ${pillars === 1 ? 'pillar' : 'pillars'}` : '';
};
const describe = (recipe: Recipe, supports: ReadonlyMap<number, number>): string => [sizeText(recipe), pillarText(supports, hands.grid.size)].filter(Boolean).join(' ');

const sizeNow = $derived.by((): string => {
	const { live, isDrawing } = hands;
	if (isDrawing && aiming.draft) return describe(aiming.draft.recipe, aiming.draft.supports);
	if (isDrawing && aiming.marked) return `${aiming.marked.cells.size} ${aiming.marked.cells.size === 1 ? 'block' : 'blocks'}`;
	return live && !isOnlyStart(live.recipe) ? describe(live.recipe, live.supports) : '';
});

function useTool(next: Tool) {
	if (lines.isAdding) lines.stopAdding();
	// The live part stays for Select, so "Build" and then "Move" is one flow.
	if (next !== 'select') hands.letGo();
	aiming.clear();
	hands.note = '';
	hand.tool = next;
}

function take(held: Held) {
	hands.letGo();
	aiming.clear();
	halls.startFrom(null);
	hand.take(held);
}

/** A new material is for the live part. With nothing live, it is for the next part. */
function useMaterials(first: number, later: number | null) {
	workspace.material = first;
	workspace.upgradeTo = later !== null && later > first ? later : null;
	const last = workspace.upgradeTo ?? first;
	hands.change((live) => ({ ...live, recipe: withMaterial(live.recipe, first, last), riders: live.riders.map((rider) => ({ ...rider, recipe: withMaterial(rider.recipe, first, last) })), supports: NO_CELLS }));
}

function pull(face: Face, by: number, isDone: boolean) {
	if (!hands.live) return;
	pulled ??= hands.live;
	const { grid } = hands.now.world;
	const next = pullPart(grid.size, pulled.recipe, face, by);
	hands.show({ world: hands.now.world, live: { ...resized(grid, pulled, next), supports: hands.live.supports } });
	if (!isDone) return;
	pulled = null;
	hands.finish(by !== 0);
	if (by) rememberSize(next, face);
}

/** The next part starts as large as this one. */
function rememberSize({ kind, box }: Recipe, face: Face) {
	const [, , height] = sizeOf(box);
	if (kind === 'pit') hand.pitDepth = height;
	else if (face === 'z1' && (kind === 'wall' || kind === 'pillar')) hand.wallHeight = height;
	else if (face === 'z1' && kind === 'room') hand.wallHeight = height - 1;
}

/** Puts a copy right next to the live part. The copy is live, so the next drag moves it. */
function copy() {
	const { live, now } = hands;
	if (!live) return;
	const { x0, x1, y0, y1 } = live.recipe.box;
	const { size } = now.world.grid;
	const [width, depth] = [x1 - x0 + 2, y1 - y0 + 2];
	const step = [[width, 0], [-width, 0], [0, depth], [0, -depth]].find(([dx, dy]) => x0 + dx >= 0 && x1 + dx < size && y0 + dy >= 0 && y1 + dy < size) ?? [1, 1];
	hands.act({ world: hands.world, live: moved(hands.world.grid, copied(live, hands.freshId), step[0], step[1], 0) });
	hand.tool = 'select';
	hands.note = 'This is the copy. Drag it to its place.';
}

function nudge(dx: number, dy: number, dz: number) {
	// A ramp goes up at its bend. It stays on the ground where it starts.
	if (dz && liveKind === 'ramp' && lines.bendAt > 0) hands.change((live) => lifted(live, dz));
	else hands.change((live) => moved(hands.now.world.grid, live, dx, dy, dz));
}

/** The block under a single selected block. Null when more is selected. */
const oneCell = $derived.by((): number | null => {
	const cells = hands.live?.recipe.cut?.cells.filter(isThing) ?? [];
	return cells.length === 1 ? cells[0] : null;
});

function setLevel(next: number | null) {
	hands.letGo();
	workspace.isCut = next !== null;
	if (next !== null) workspace.layer = next;
}

export const actions = {
	useTool,
	take,
	/** Ends what goes on, one thing at a time: the line that gets longer, and then the live part. */
	done() {
		if (lines.isAdding) lines.stopAdding();
		else hands.letGo();
	},
	pull,
	copy,
	nudge,
	remove: () => hands.live && hands.act({ world: hands.now.world, live: null }),
	selectAll() {
		useTool('select');
		hands.pickUp(hands.grid.cells.keys());
	},
	/** All blocks of the open level, as one group. */
	selectLevel() {
		const { size, cells } = hands.grid;
		const start = workspace.layer * size * size;
		useTool('select');
		hands.pickUp(Array.from({ length: size * size }, (_, at) => start + at).filter((index) => isThing(cells[index])));
	},
	/** Turns the live part with all that goes with it. With nothing live, it turns what is in the hand. */
	turn() {
		if (hands.live) hands.change((live) => turned(hands.now.world.grid, live));
		else hand.turnRight();
	},
	tip() {
		hand.tip();
		if (liveKind === 'block' && isBlock(hands.live!.recipe.cell)) editRecipe((recipe) => ({ ...recipe, cell: hand.now.cell }));
	},
	get oneCell(): number | null {
		return oneCell;
	},
	/** Takes the same kind of block in the hand as the one that is selected. */
	buildWithThis() {
		if (oneCell === null) return;
		const cell = oneCell;
		take(hand.held);
		hand.takeCell(cell);
	},
	/** Saves the live part for all bases. */
	savePart(name: string) {
		const { live } = hands;
		if (!live) return;
		const { size, cells } = hands.grid;
		const own = new Set(hands.ownCells);
		const alone = { size, cells: cells.map((cell, index) => (own.has(index) ? cell : EMPTY)) };
		settings.addPart(cutPart(alone, boundsOf(alone) ?? live.recipe.box, name));
		hands.note = `"${name}" is in the list of parts now.`;
	},

	// ---------- The options of a part

	get subject(): Kind | null {
		return subject;
	},
	get name(): string {
		const { live } = hands;
		if (!live) return '';
		const { kind, cell } = live.recipe;
		if (kind !== 'block') return nameOf(kind);
		return isFitting(cell) ? FITTINGS[fittingOf(cell)].name : cell === EMPTY ? 'Earth' : nameOf(kind);
	},
	get size(): string {
		return sizeNow;
	},
	get material(): number {
		const cell = hands.live?.recipe.cell;
		return cell !== undefined && isBlock(cell) ? firstMaterial(cell) : workspace.material;
	},
	get later(): number | null {
		const cell = hands.live?.recipe.cell;
		if (cell === undefined || !isBlock(cell)) return workspace.upgradeTo;
		return lastMaterial(cell) > firstMaterial(cell) ? lastMaterial(cell) : null;
	},
	useMaterials,
	get style(): string {
		return hands.live?.recipe.style ?? (subject ? hand.now.styleOf(subject) : '');
	},
	setStyle(style: string) {
		if (!subject) return;
		hand.setStyle(subject, style);
		if (liveKind === 'ramp') editRamp({ style });
		else hands.change((live) => resized(hands.now.world.grid, live, fitBox({ ...live.recipe, style })));
	},
	get rampWidth(): number {
		return hands.live?.recipe.width ?? hand.rampWidth;
	},
	setRampWidth(width: number) {
		hand.rampWidth = width;
		if (liveKind === 'hall') editHallWidth(width);
		else editRamp({ width });
	},
	get edge(): PathEdge {
		if (hands.live) return hands.live.recipe.edge ?? 'open';
		return subject === 'hall' ? hand.hallEdge : hand.edge;
	},
	setEdge(edge: PathEdge) {
		if (subject === 'hall') hand.hallEdge = edge;
		else hand.edge = edge;
		if (liveKind === 'ramp' || liveKind === 'hall') editRecipe((recipe) => ({ ...recipe, edge }));
	},
	/** How high the legs of the live part are. 0 on the ground. */
	get stilts(): number {
		return hands.live ? stiltsOf(hands.now.world.grid, hands.live) : 0;
	},
	setStilts: (height: number) => hands.change((live) => onStilts(hands.now.world.grid, live, height)),
	get windows(): string {
		return hands.live?.recipe.windows ?? '';
	},
	setWindows: (windows: string) => editRecipe((recipe) => ({ ...recipe, windows: windows || undefined })),
	get hasTorches(): boolean {
		return hands.live?.recipe.hasTorches ?? false;
	},
	setTorches: (hasTorches: boolean) => editRecipe((recipe) => ({ ...recipe, hasTorches: hasTorches || undefined })),
	get slope(): Rise {
		return hand.slope;
	},
	get isHollow(): boolean {
		return hands.live?.recipe.isHollow ?? hand.isHollow;
	},
	setHollow(isHollow: boolean) {
		hand.isHollow = isHollow;
		if (liveKind === 'block') editRecipe((recipe) => ({ ...recipe, isHollow }));
	},
	get mirror() {
		return hands.live ? (hands.live.recipe.mirror ?? { x: false, y: false }) : hand.mirror;
	},
	flipMirror(axis: 'x' | 'y') {
		const next = { ...this.mirror, [axis]: !this.mirror[axis] };
		if (hands.live) hands.change((live) => ({ ...live, supports: NO_CELLS, recipe: { ...live.recipe, mirror: next }, riders: live.riders.map((rider) => ({ ...rider, recipe: { ...rider.recipe, mirror: next } })) }));
		else hand.flipMirror(axis);
	},

	// ---------- Levels

	/** The open level. Null when all levels are in sight. */
	get level(): number | null {
		return workspace.isCut ? workspace.layer : null;
	},
	setLevel,
	stepLevel(by: 1 | -1) {
		const top = boundsOf(hands.grid)?.z1 ?? GROUND;
		if (!workspace.isCut && workspace.view === 'model') setLevel(by < 0 ? top : Math.min(LAYERS - 1, top + 1));
		else workspace.layer += by;
	},
};
