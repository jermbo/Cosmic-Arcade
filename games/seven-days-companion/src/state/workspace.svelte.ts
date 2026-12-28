// What the player holds and looks at: the tool, the brush, the layer, the selection. None of it is saved.
import { MapCamera } from '../map/map-camera.ts';
import { block, fitting, isBlock, isFitting, firstMaterial, fittingOf, lastMaterial, shapeOf, tiltOf, turnOf } from '../engine/cell.ts';
import type { Stage } from '../engine/cell.ts';
import { turnPart } from '../engine/edit.ts';
import type { Brush, Part } from '../engine/edit.ts';
import { boundsOf, GROUND, LAYERS } from '../engine/grid.ts';
import type { Box, Spot } from '../engine/grid.ts';
import { tiltsOf } from '../engine/orient.ts';
import { store } from './designs.svelte.ts';
import { look } from './look.svelte.ts';
import { router } from './router.svelte.ts';
import type { Screen } from './router.svelte.ts';

export type Tool = 'draw' | 'fill' | 'walls' | 'erase' | 'pick' | 'select' | 'path' | 'wrap';
/** `both` needs a wide screen, and `sides` is only in Construction. */
export type View = 'map' | 'model' | 'both' | 'sides';

/** What the brush draws: a shape in a material, or a fitting, or earth. */
export type BrushKind = { type: 'block'; shape: number } | { type: 'fitting'; fitting: number } | { type: 'earth' };

/** A part that is not put down yet. The player moves it around first. */
export interface Placing {
	part: Part;
	at: Spot;
	/** The box it came from, when it is moved and not copied. */
	from: Box | null;
}

export const MAX_HEIGHT = 16;
const MAX_RECENT = 6;

let tool = $state<Tool>('draw');
let kind = $state.raw<BrushKind>({ type: 'block', shape: 0 });
let material = $state(2);
/** The material for later. Null when no upgrade is planned. */
let upgradeTo = $state<number | null>(null);
let turn = $state(0);
/** Which side of the block is up. */
let tilt = $state(0);
let height = $state(1);
let mirrorX = $state(false);
let mirrorY = $state(false);
let layer = $state(GROUND);
/** Every tap in 3D lands on the open layer, also in the air. */
let holdsLevel = $state(false);
/** Each screen keeps the view that the player chose. */
let views = $state.raw<Partial<Record<Screen, View>>>({});
/** What the brush had before, the last one first. */
let recent = $state.raw<BrushKind[]>([{ type: 'block', shape: 0 }]);
let stage = $state<Stage>('last');
let showsStability = $state(false);
let isCut = $state(false);
/** Shows the route of the zombies while the player designs. */
let showsRoute = $state(false);
/** Marks what is new since the last horde. */
let showsGrowth = $state(false);
/** Shows the reach of the traps. */
let showsRanges = $state(false);
let selection = $state.raw<Box | null>(null);
let corner = $state.raw<Spot | null>(null);
let placing = $state.raw<Placing | null>(null);

const cell = $derived.by(() => {
	if (kind.type === 'fitting') return fitting(kind.fitting, turn);
	if (kind.type === 'earth') return 0;
	return block(material, kind.shape, turn, Math.max(material, upgradeTo ?? material), tilt);
});

/** Build opens in 3D and the guide on the plan. On a wide screen, both fit, except in Build: there the 3D view gets all the room. */
const viewNow = $derived.by((): View => {
	const chosen = views[router.screen];
	if (chosen && (chosen !== 'both' || look.isWide)) return chosen;
	if (router.screen !== 'build' && look.isWide) return 'both';
	return router.screen === 'construction' ? 'map' : 'model';
});

const clampLayer = (z: number): number => Math.max(0, Math.min(LAYERS - 1, z));

function dropHeld() {
	corner = null;
	placing = null;
	selection = null;
}

const isSameKind = (a: BrushKind, b: BrushKind): boolean => JSON.stringify(a) === JSON.stringify(b);

/** Build and Test look at the same place of the plan. */
export const planCamera = new MapCamera();

export const workspace = {
	get tool(): Tool {
		return tool;
	},
	set tool(next: Tool) {
		tool = next;
		dropHeld();
	},
	get kind(): BrushKind {
		return kind;
	},
	set kind(next: BrushKind) {
		if (!isSameKind(kind, next)) tilt = 0;
		kind = next;
		recent = [next, ...recent.filter((other) => !isSameKind(other, next))].slice(0, MAX_RECENT);
		if (tool !== 'draw' && tool !== 'fill' && tool !== 'walls') this.tool = 'draw';
	},
	get material(): number {
		return material;
	},
	set material(next: number) {
		material = next;
		if (upgradeTo !== null && upgradeTo <= next) upgradeTo = null;
	},
	get upgradeTo(): number | null {
		return upgradeTo;
	},
	set upgradeTo(next: number | null) {
		upgradeTo = next;
	},
	get turn(): number {
		return turn;
	},
	turnRight() {
		if (placing) placing = { ...placing, part: turnPart(placing.part) };
		else turn = (turn + 1) % 4;
	},
	get tilt(): number {
		return tilt;
	},
	/** Lays the block on its next side. It skips the ways that look the same. */
	tip() {
		if (kind.type !== 'block') return;
		const ways: number[] = tiltsOf(kind.shape);
		tilt = ways[(ways.indexOf(tilt) + 1) % ways.length];
	},
	get canTip(): boolean {
		return kind.type === 'block' && tiltsOf(kind.shape).length > 1;
	},
	get recent(): BrushKind[] {
		return recent;
	},
	get height(): number {
		return height;
	},
	set height(next: number) {
		height = Math.max(1, Math.min(MAX_HEIGHT, next));
	},
	get mirrorX(): boolean {
		return mirrorX;
	},
	set mirrorX(next: boolean) {
		mirrorX = next;
	},
	get mirrorY(): boolean {
		return mirrorY;
	},
	set mirrorY(next: boolean) {
		mirrorY = next;
	},
	get brush(): Brush {
		return { cell, height, mirrorX, mirrorY };
	},
	get layer(): number {
		return layer;
	},
	set layer(next: number) {
		const z = clampLayer(next);
		if (placing) placing = { ...placing, at: { ...placing.at, z } };
		layer = z;
	},
	get view(): View {
		return viewNow;
	},
	set view(next: View) {
		views = { ...views, [router.screen]: next };
	},
	/** For what makes sense only in 3D. */
	showModel() {
		if (viewNow !== 'both') this.view = 'model';
	},
	get holdsLevel(): boolean {
		return holdsLevel;
	},
	set holdsLevel(next: boolean) {
		holdsLevel = next;
	},
	get stage(): Stage {
		return stage;
	},
	set stage(next: Stage) {
		stage = next;
	},
	get showsStability(): boolean {
		return showsStability;
	},
	set showsStability(next: boolean) {
		showsStability = next;
	},
	/** True when the 3D view hides the layers above the open one. */
	get isCut(): boolean {
		return isCut;
	},
	set isCut(next: boolean) {
		isCut = next;
	},

	get showsRoute(): boolean {
		return showsRoute || tool === 'path';
	},
	set showsRoute(next: boolean) {
		showsRoute = next;
	},
	get showsRanges(): boolean {
		return showsRanges;
	},
	set showsRanges(next: boolean) {
		showsRanges = next;
	},
	get showsGrowth(): boolean {
		return showsGrowth;
	},
	set showsGrowth(next: boolean) {
		showsGrowth = next;
	},

	/** The first corner of an area that a tap started. The next tap ends it. */
	get corner() {
		return corner;
	},
	set corner(next: Spot | null) {
		corner = next;
	},
	get selection(): Box | null {
		return selection;
	},
	set selection(next: Box | null) {
		selection = next;
	},
	selectAll() {
		this.tool = 'select';
		selection = boundsOf(store.open.grid);
	},

	get placing(): Placing | null {
		return placing;
	},
	startPlacing(part: Part, at: Spot, from: Box | null = null) {
		corner = null;
		selection = null;
		placing = { part, at, from };
		layer = clampLayer(at.z);
	},
	movePlacing(dx: number, dy: number) {
		if (placing) placing = { ...placing, at: { ...placing.at, x: placing.at.x + dx, y: placing.at.y + dy } };
	},
	/** Puts the middle of the part on a cell. */
	centerPlacing(x: number, y: number) {
		if (placing) placing = { ...placing, at: { ...placing.at, x: x - ((placing.part.width - 1) >> 1), y: y - ((placing.part.depth - 1) >> 1) } };
	},
	stopPlacing: () => (placing = null),
	cancel: dropHeld,

	/** Takes the brush from a block that is there. */
	pickUp(picked: number) {
		if (!isBlock(picked) && !isFitting(picked)) return;
		if (isBlock(picked)) {
			material = firstMaterial(picked);
			upgradeTo = lastMaterial(picked) > material ? lastMaterial(picked) : null;
			this.kind = { type: 'block', shape: shapeOf(picked) };
		} else this.kind = { type: 'fitting', fitting: fittingOf(picked) };
		turn = turnOf(picked);
		tilt = tiltOf(picked);
		this.tool = 'draw';
	},
	/** For a new design: the old layer and selection mean nothing there. */
	reset() {
		dropHeld();
		layer = GROUND;
	},
};
