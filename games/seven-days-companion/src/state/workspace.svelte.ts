// What the player holds and looks at: the tool, the brush, the layer, the selection. None of it is saved.
import { MapCamera } from '../map/map-camera.ts';
import { block, fitting, isBlock, isFitting, firstMaterial, fittingOf, lastMaterial, shapeOf, turnOf } from '../engine/cell.ts';
import type { Stage } from '../engine/cell.ts';
import { turnPart } from '../engine/edit.ts';
import type { Brush, Part } from '../engine/edit.ts';
import { boundsOf, GROUND, LAYERS } from '../engine/grid.ts';
import type { Box, Spot } from '../engine/grid.ts';
import { store } from './designs.svelte.ts';

export type Tool = 'draw' | 'fill' | 'walls' | 'erase' | 'pick' | 'select' | 'path' | 'wrap';
export type View = 'map' | 'model';

/** What the brush draws: a shape in a material, or a fitting, or earth. */
export type BrushKind = { type: 'block'; shape: number } | { type: 'fitting'; fitting: number } | { type: 'earth' };

/** A part that is not put down yet. The player moves it around first. */
export interface Placing {
	part: Part;
	at: Spot;
	/** The box it came from, when it is moved and not copied. */
	from: Box | null;
}

const MAX_HEIGHT = 16;

let tool = $state<Tool>('draw');
let kind = $state.raw<BrushKind>({ type: 'block', shape: 0 });
let material = $state(2);
/** The material for later. Null when no upgrade is planned. */
let upgradeTo = $state<number | null>(null);
let turn = $state(0);
let height = $state(1);
let mirrorX = $state(false);
let mirrorY = $state(false);
let layer = $state(GROUND);
let view = $state<View>('map');
let stage = $state<Stage>('last');
let showsStability = $state(false);
let isCut = $state(false);
/** Shows the route of the zombies while the player designs. */
let showsRoute = $state(false);
/** Marks what is new since the last horde. */
let showsGrowth = $state(false);
let selection = $state.raw<Box | null>(null);
let corner = $state.raw<{ x: number; y: number } | null>(null);
let placing = $state.raw<Placing | null>(null);

const cell = $derived.by(() => {
	if (kind.type === 'fitting') return fitting(kind.fitting, turn);
	if (kind.type === 'earth') return 0;
	return block(material, kind.shape, turn, Math.max(material, upgradeTo ?? material));
});

const clampLayer = (z: number): number => Math.max(0, Math.min(LAYERS - 1, z));

function dropHeld() {
	corner = null;
	placing = null;
	selection = null;
}

/** Design and Zombies look at the same place of the plan. */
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
		kind = next;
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
		return view;
	},
	set view(next: View) {
		view = next;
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
	set corner(next: { x: number; y: number } | null) {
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
		turn = turnOf(picked);
		if (isBlock(picked)) {
			material = firstMaterial(picked);
			upgradeTo = lastMaterial(picked) > material ? lastMaterial(picked) : null;
			kind = { type: 'block', shape: shapeOf(picked) };
		} else kind = { type: 'fitting', fitting: fittingOf(picked) };
		this.tool = 'draw';
	},
	/** For a new design: the old layer and selection mean nothing there. */
	reset() {
		dropHeld();
		layer = GROUND;
	},
};
