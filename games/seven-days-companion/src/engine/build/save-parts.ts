// The parts of a base as plain data, for saving. A part that cannot be read falls apart into its blocks, and nothing else is lost.
import { FITTINGS, SHAPES } from '../../config/blocks.ts';
import { isKnownCell } from '../cell.ts';
import { LAYERS } from '../grid.ts';
import type { Box, Grid, Spot } from '../grid.ts';
import { PATH_EDGES } from '../path.ts';
import { TOP_LEVEL } from './lane.ts';
import { isWay, KINDS, STYLES } from './recipe.ts';
import type { Fit, Member, Recipe } from './recipe.ts';
import type { Link } from './route.ts';
import { noParts } from './world.ts';
import type { Built, PartMap } from './world.ts';

type Loose = Record<string, unknown>;
interface SavedPart {
	id: number;
	recipe: Loose;
	host: number | null;
	fit: Fit;
	from?: number | null;
}
export interface SavedParts {
	owner: string;
	list: SavedPart[];
}

const FITS: Fit[] = ['top', 'way', 'side', 'in'];
const MAX_LIST = 600;
const MAX_WIDTH = 9;
/** A group can be in a group's list only once, so nothing goes deeper than this. */
const MAX_DEPTH = 3;

// ---------- Equal numbers in a row become one number and a count

export function writeRuns(numbers: ArrayLike<number>): string {
	const runs: string[] = [];
	for (let start = 0; start < numbers.length; ) {
		let end = start + 1;
		while (end < numbers.length && numbers[end] === numbers[start]) end++;
		runs.push(numbers[start].toString(36) + (end - start > 1 ? `-${(end - start).toString(36)}` : ''));
		start = end;
	}
	return runs.join('_');
}

/** Null when it does not have exactly this many numbers. */
export function readRuns(text: unknown, length: number): number[] | null {
	if (typeof text !== 'string') return null;
	const numbers: number[] = [];
	for (const run of text.split('_')) {
		const parts = /^([0-9a-z]{1,5})(?:-([0-9a-z]{1,4}))?$/.exec(run);
		if (!parts) return null;
		const count = parts[2] ? parseInt(parts[2], 36) : 1;
		if (count < 1 || numbers.length + count > length) return null;
		const value = parseInt(parts[1], 36);
		for (let at = 0; at < count; at++) numbers.push(value);
	}
	return numbers.length === length ? numbers : null;
}

// ---------- Writing

/** Only the parts that still have a block, with low numbers from 1 on. */
export function writeParts({ owner, built }: PartMap): SavedParts {
	const used = new Set(owner);
	const numbers = new Map([...built.keys()].filter((id) => used.has(id)).map((id, at) => [id, at + 1]));
	const numberOf = (id: number | null) => (id === null ? null : (numbers.get(id) ?? null));
	const list = [...numbers].map(([id, number]) => {
		const { recipe, host, fit, from } = built.get(id)!;
		return { id: number, recipe: writeRecipe(recipe), host: numberOf(host), fit, from: from ? numberOf(from) : undefined };
	});
	return { owner: writeRuns(owner.map((id) => numbers.get(id) ?? 0)), list };
}

function writeRecipe({ cut, members, ...plain }: Recipe): Loose {
	return {
		...plain,
		cut: cut && { ...cut, cells: writeRuns(cut.cells) },
		members: members && { parts: members.parts.map((part) => ({ ...part, recipe: writeRecipe(part.recipe) })), owners: writeRuns(members.owners) },
	};
}

// ---------- Reading

const isWhole = (value: unknown, least: number, most: number): value is number => typeof value === 'number' && Number.isInteger(value) && value >= least && value <= most;
const isLoose = (value: unknown): value is Loose => typeof value === 'object' && value !== null;
const isCell = (cell: number): boolean => isKnownCell(cell, { materials: 4, shapes: SHAPES.length, fittings: FITTINGS.length });
const isListOf = <Item>(value: unknown, isItem: (item: unknown) => item is Item): value is Item[] => Array.isArray(value) && value.length > 0 && value.length <= MAX_LIST && value.every(isItem);

export function readParts(value: unknown, grid: Grid): PartMap {
	const none = noParts(grid);
	if (!isLoose(value) || !Array.isArray(value.list)) return none;
	const owner = readRuns(value.owner, grid.cells.length);
	if (!owner) return none;
	const built = new Map<number, Built>();
	for (const part of value.list) {
		const member = readMember(part, grid.size, MAX_DEPTH);
		if (member) built.set(member.id, { recipe: member.recipe, host: member.host, fit: member.fit, from: member.from });
	}
	return { owner: Uint16Array.from(owner, (id) => (built.has(id) ? id : 0)), built };
}

function readMember(value: unknown, size: number, depth: number): Member | null {
	if (!isLoose(value) || !isWhole(value.id, 1, 65535)) return null;
	const recipe = readRecipe(value.recipe, size, depth);
	const fit = FITS.find((one) => one === value.fit);
	return recipe && fit ? { id: value.id, recipe, host: isWhole(value.host, 1, 65535) ? value.host : null, fit, from: isWhole(value.from, 1, 65535) ? value.from : undefined } : null;
}

function readRecipe(value: unknown, size: number, depth: number): Recipe | null {
	if (!isLoose(value) || depth === 0) return null;
	const isSpot = (spot: unknown): spot is Spot => isLoose(spot) && isWhole(spot.x, 0, size - 1) && isWhole(spot.y, 0, size - 1) && isWhole(spot.z, 0, TOP_LEVEL + 1);
	const isRect = (rect: unknown): rect is { x0: number; y0: number; x1: number; y1: number } => isLoose(rect) && isWhole(rect.x0, 0, size - 1) && isWhole(rect.y0, 0, size - 1) && isWhole(rect.x1, rect.x0, size - 1) && isWhole(rect.y1, rect.y0, size - 1);
	const readLink = (value: unknown): Link | undefined => {
		if (!isSpot(value)) return undefined;
		const { turn: way, isDoor } = value as Spot & Loose;
		return isWhole(way, 0, 3) ? { x: value.x, y: value.y, z: value.z, turn: way, isDoor: isDoor === true } : undefined;
	};
	const kind = KINDS.find((one) => one === value.kind);
	const { box, cell, turn, style, axis, width, edge, areas, points, sketch, link, mirror } = value;
	if (!kind || !isRect(box) || !isTall(box)) return null;
	if (typeof cell !== 'number' || !isCell(cell) || !isWhole(turn, 0, 3) || typeof style !== 'string' || !isWhole(axis, 0, 2)) return null;
	const isLine = isWay(kind) || kind === 'wall';
	if (isLine !== (points !== undefined) || (points !== undefined && !isListOf(points, isSpot)) || (sketch !== undefined && !isListOf(sketch, isSpot)) || (areas !== undefined && !isListOf(areas, isRect))) return null;
	const recipe: Recipe = { kind, box, cell, turn, style, axis: axis as Recipe['axis'], isHollow: value.isHollow === true, areas, points, sketch };
	if (isWhole(width, 1, MAX_WIDTH)) recipe.width = width;
	const sides = PATH_EDGES.find((one) => one.value === edge);
	if (sides) recipe.edge = sides.value;
	if (isLoose(mirror) && (mirror.x === true || mirror.y === true)) recipe.mirror = { x: mirror.x === true, y: mirror.y === true };
	recipe.link = readLink(link);
	recipe.from = readLink(value.from);
	if (kind === 'hall' && (!recipe.link !== !recipe.from)) return null;
	if (value.hasLegs === true) recipe.hasLegs = true;
	if (value.hasTorches === true) recipe.hasTorches = true;
	recipe.windows = STYLES.window!.find((one) => one.value === value.windows)?.value;
	if (isWhole(value.enter, 0, 3)) recipe.enter = value.enter;
	if (value.foe === 'beside' || value.foe === 'around') recipe.foe = value.foe;
	return kind === 'group' ? withContents(recipe, value, size, depth) : recipe;
}

const isTall = (box: Loose): box is Loose & Box => isWhole(box.z0, 0, LAYERS - 1) && isWhole(box.z1, box.z0, LAYERS - 1);

function withContents(recipe: Recipe, { cut, members }: Loose, size: number, depth: number): Recipe | null {
	if (!isLoose(cut) || !isWhole(cut.width, 1, size) || !isWhole(cut.depth, 1, size) || !isWhole(cut.height, 1, LAYERS)) return null;
	const cells = readRuns(cut.cells, cut.width * cut.depth * cut.height);
	if (!cells?.every(isCell)) return null;
	const next: Recipe = { ...recipe, cut: { name: typeof cut.name === 'string' ? cut.name : '', width: cut.width, depth: cut.depth, height: cut.height, cells } };
	if (!isLoose(members) || !Array.isArray(members.parts)) return next;
	const owners = readRuns(members.owners, cells.length);
	const parts = members.parts.map((part) => readMember(part, size, depth - 1));
	return owners && parts.every((part) => part !== null) ? { ...next, members: { parts, owners } } : next;
}
