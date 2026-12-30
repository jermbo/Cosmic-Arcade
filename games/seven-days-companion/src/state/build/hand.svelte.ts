// What the player has in the hand: the tool, the part, and how the next part will be. None of it is saved.
import { block, firstMaterial, fitting, fittingOf, isBlock, lastMaterial, shapeOf, tiltOf, turnOf } from '../../engine/cell.ts';
import { EARTH_CELL, isSameHeld, lineOf } from '../../engine/build/hand.ts';
import type { Hand, Held } from '../../engine/build/hand.ts';
import type { Rise } from '../../engine/build/lane.ts';
import { STYLES } from '../../engine/build/recipe.ts';
import type { Kind } from '../../engine/build/recipe.ts';
import { turnPart } from '../../engine/edit.ts';
import { tiltsOf } from '../../engine/orient.ts';
import type { PathEdge } from '../../engine/path.ts';
import { workspace } from '../workspace.svelte.ts';

export type Tool = 'select' | 'build' | 'erase' | 'look';

const BELT = 6;

let tool = $state<Tool>('build');
let held = $state.raw<Held>({ kind: 'room' });
/** The parts that are one key away: 1 to 6. */
let belt = $state.raw<Held[]>([{ kind: 'room' }, { kind: 'ramp' }, { kind: 'wall' }, { kind: 'roof' }, { kind: 'door' }, { kind: 'block', shape: 0 }]);
let turn = $state(0);
let tilt = $state(0);
let isHollow = $state(false);
let mirror = $state.raw({ x: false, y: false });
let styles = $state.raw<Partial<Record<Kind, string>>>({});
let edge = $state<PathEdge>('open');
let hallEdge = $state<PathEdge>('walls');
let wallHeight = $state(3);
let rampWidth = $state(1);
let pitDepth = $state(3);
/** What a painted ramp does now: go up, stay flat or go down. */
let slope = $state<Rise>(1);
let hasAutoPillars = $state(true);

const styleOf = (kind: Kind): string => styles[kind] ?? STYLES[kind]?.[0].value ?? '';

const cell = $derived.by((): number => {
	const { material } = workspace;
	const later = Math.max(material, workspace.upgradeTo ?? material);
	if (held.kind === 'earth') return EARTH_CELL;
	if (held.kind !== 'block') return block(material, 0, 0, later);
	return 'fitting' in held ? fitting(held.fitting, turn) : block(material, held.shape, turn, later, tilt);
});
const now = $derived<Hand>({ held, cell, turn, isHollow, mirror: mirror.x || mirror.y ? mirror : undefined, edge, hallEdge, wallHeight, rampWidth, pitDepth, styleOf });
const line = $derived(lineOf(now));

export const hand = {
	/** All of it, for the engine. */
	get now(): Hand {
		return now;
	},
	/** The kind of line that a drag paints. Null for a hand that does not paint. */
	get line() {
		return line;
	},
	get tool(): Tool {
		return tool;
	},
	set tool(next: Tool) {
		tool = next;
	},
	get held(): Held {
		return held;
	},
	get belt(): Held[] {
		return belt;
	},
	take(next: Held) {
		if (!isSameHeld(next, held)) tilt = 0;
		held = next;
		if (!belt.some((one) => isSameHeld(one, next))) belt = [next, ...belt].slice(0, BELT);
		tool = 'build';
	},
	/** Takes the same kind of block as this one. */
	takeCell(cell: number) {
		if (isBlock(cell)) {
			workspace.material = firstMaterial(cell);
			workspace.upgradeTo = lastMaterial(cell) > firstMaterial(cell) ? lastMaterial(cell) : null;
		}
		this.take(isBlock(cell) ? { kind: 'block', shape: shapeOf(cell) } : { kind: 'block', fitting: fittingOf(cell) });
		turn = turnOf(cell);
		tilt = tiltOf(cell);
	},
	turnRight() {
		if (held.kind === 'saved') held = { kind: 'saved', part: turnPart(held.part) };
		else turn = (turn + 1) % 4;
	},
	get canTip(): boolean {
		return 'shape' in held && tiltsOf(held.shape).length > 1;
	},
	/** Lays the block on its next side. It skips the ways that look the same. */
	tip() {
		if (!('shape' in held)) return;
		const ways: number[] = tiltsOf(held.shape);
		tilt = ways[(ways.indexOf(tilt) + 1) % ways.length];
	},
	get isHollow(): boolean {
		return isHollow;
	},
	set isHollow(next: boolean) {
		isHollow = next;
	},
	get mirror() {
		return mirror;
	},
	flipMirror: (axis: 'x' | 'y') => (mirror = { ...mirror, [axis]: !mirror[axis] }),
	setStyle: (kind: Kind, style: string) => (styles = { ...styles, [kind]: style }),
	get edge(): PathEdge {
		return edge;
	},
	set edge(next: PathEdge) {
		edge = next;
	},
	get hallEdge(): PathEdge {
		return hallEdge;
	},
	set hallEdge(next: PathEdge) {
		hallEdge = next;
	},
	get rampWidth(): number {
		return rampWidth;
	},
	set rampWidth(next: number) {
		rampWidth = next;
	},
	set wallHeight(next: number) {
		wallHeight = Math.max(1, next);
	},
	set pitDepth(next: number) {
		pitDepth = next;
	},
	get slope(): Rise {
		return slope;
	},
	set slope(next: Rise) {
		slope = next;
	},
	get hasAutoPillars(): boolean {
		return hasAutoPillars;
	},
	set hasAutoPillars(next: boolean) {
		hasAutoPillars = next;
	},
};
