// What is saved, and how a saved text is checked when it is read.
import { DEFAULT_DATA, FITTINGS } from '../config/blocks.ts';
import type { GameData, NumberKey } from '../config/blocks.ts';
import { isKnownCell } from './cell.ts';
import { readCode, writeCode } from './code.ts';
import type { Part } from './edit.ts';
import { LAYERS, newGrid } from './grid.ts';
import type { Grid } from './grid.ts';
import type { Side } from './routes.ts';

export const SCHEMA_VERSION = 1;
export const SETTINGS_KEY = 'seven-days-companion';
export const designKey = (id: string): string => `${SETTINGS_KEY}.design.${id}`;

export interface Design {
	id: string;
	name: string;
	grid: Grid;
	/** The cell where the player stands on horde night. */
	spot: number | null;
	/** The sides that the zombies come from. */
	sides: Side[];
	/** The corner of the base where the build starts: 0 front left, 1 back left, 2 back right, 3 front right. */
	corner: number;
	/** The compass direction of the back of the plan: 0 north, 1 east, 2 south, 3 west. */
	facing: number;
	/** All the materials gathered so far, the used ones too. */
	gathered: number[];
	/** The check marks of the build guide. See `markOf` in guide.ts. */
	marks: Set<number>;
	changedAt: number;
}

export type Theme = 'system' | 'light' | 'dark';

export interface Settings {
	theme: Theme;
	data: GameData;
	/** How many blocks one step of the build guide has at most. */
	tripSize: number;
	designIds: string[];
	openId: string | null;
	parts: Part[];
}

export const TRIP_SIZES = [20, 40, 80, 9999] as const;
export const MAX_NAME = 50;

export const newSettings = (): Settings => ({ theme: 'system', data: structuredClone(DEFAULT_DATA), tripSize: 40, designIds: [], openId: null, parts: [] });

export function newDesign(id: string, name: string, grid: Grid = newGrid(31)): Design {
	return { id, name, grid, spot: null, sides: [2], corner: 0, facing: 0, gathered: [0, 0, 0, 0], marks: new Set(), changedAt: 0 };
}

export function writeDesign(design: Design): string {
	const { grid, marks, ...plain } = design;
	return JSON.stringify({ schemaVersion: SCHEMA_VERSION, ...plain, code: writeCode(grid), marks: [...marks] });
}

type Loose = Record<string, unknown>;

function parse(text: string | null): Loose | null {
	if (text === null) return null;
	try {
		const value: unknown = JSON.parse(text);
		return typeof value === 'object' && value !== null && (value as Loose).schemaVersion === SCHEMA_VERSION ? (value as Loose) : null;
	} catch {
		return null;
	}
}

const isWhole = (value: unknown, below: number): value is number => typeof value === 'number' && Number.isInteger(value) && value >= 0 && value < below;
const wholeOr = (value: unknown, below: number, other: number): number => (isWhole(value, below) ? value : other);
const listOf = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);
const cleanName = (value: unknown, other: string): string => (typeof value === 'string' && value.trim() ? value.slice(0, MAX_NAME) : other);

/** Null when the design cannot be read. A small wrong part gets its start value. */
export function readDesign(text: string | null): Design | null {
	const saved = parse(text);
	if (!saved || typeof saved.id !== 'string' || typeof saved.code !== 'string') return null;
	const grid = readCode(saved.code);
	if (!grid) return null;
	const start = newDesign(saved.id, cleanName(saved.name, 'Untitled base'), grid);
	const sides = listOf(saved.sides).filter((side): side is Side => isWhole(side, 4));
	return {
		...start,
		spot: isWhole(saved.spot, grid.cells.length) ? saved.spot : null,
		sides: sides.length ? [...new Set(sides)] : start.sides,
		corner: wholeOr(saved.corner, 4, 0),
		facing: wholeOr(saved.facing, 4, 0),
		gathered: start.gathered.map((_, material) => wholeOr(listOf(saved.gathered)[material], 1e9, 0)),
		marks: new Set(listOf(saved.marks).filter((mark): mark is number => isWhole(mark, 3_000_000))),
		changedAt: wholeOr(saved.changedAt, Number.MAX_SAFE_INTEGER, 0),
	};
}

export const writeSettings = (settings: Settings): string => JSON.stringify({ schemaVersion: SCHEMA_VERSION, ...settings });

export function readSettings(text: string | null): Settings {
	const saved = parse(text);
	const settings = newSettings();
	if (!saved) return settings;
	return {
		theme: saved.theme === 'light' || saved.theme === 'dark' ? saved.theme : 'system',
		data: readData(saved.data),
		tripSize: TRIP_SIZES.find((size) => size === saved.tripSize) ?? settings.tripSize,
		designIds: listOf(saved.designIds).filter((id): id is string => typeof id === 'string'),
		openId: typeof saved.openId === 'string' ? saved.openId : null,
		parts: listOf(saved.parts).filter(isPart),
	};
}

/** The smallest number each value can have. A mass of 0 would make every arm endless. */
export const LEAST: Record<NumberKey, number> = { mass: 1, sideSupport: 1, addCost: 0, hitPoints: 1, breakCost: 1 };
const MOST = 1_000_000;

const numberOr = (value: unknown, least: number, other: number): number => (typeof value === 'number' && Number.isFinite(value) && value >= least && value <= MOST ? value : other);

function readData(value: unknown): GameData {
	const data = structuredClone(DEFAULT_DATA);
	const saved = (typeof value === 'object' && value !== null ? value : {}) as Loose;
	data.materials.forEach((material, position) => {
		const numbers = (listOf(saved.materials)[position] ?? {}) as Loose;
		for (const key of Object.keys(LEAST) as NumberKey[]) material[key] = numberOr(numbers[key], LEAST[key], material[key]);
	});
	data.fittingBreakCost = numberOr(saved.fittingBreakCost, 1, data.fittingBreakCost);
	data.jumpGap = wholeOr(saved.jumpGap, 5, data.jumpGap);
	data.rageFall = numberOr(saved.rageFall, 1, data.rageFall);
	const ranges = (saved.ranges ?? {}) as Loose;
	for (const { id, hasRange } of FITTINGS) if (hasRange) data.ranges[id] = numberOr(ranges[id], 0, 0);
	return data;
}

const MAX_PART_SIZE = 51;

function isPart(value: unknown): value is Part {
	const part = value as Part | null;
	if (!part || typeof part.name !== 'string' || !Array.isArray(part.cells)) return false;
	if (![part.width, part.depth].every((side) => isWhole(side, MAX_PART_SIZE + 1) && side > 0) || !isWhole(part.height, LAYERS + 1)) return false;
	return part.cells.length === part.width * part.depth * part.height && part.cells.every((cell) => typeof cell === 'number' && isKnownCell(cell, { materials: 4, shapes: 5, fittings: FITTINGS.length }));
}
