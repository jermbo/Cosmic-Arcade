// What is saved, and how a saved text is checked when it is read.
import { DEFAULT_DATA, FITTINGS, SHAPES } from '../config/blocks.ts';
import type { GameData, NumberKey } from '../config/blocks.ts';
import { readParts, writeParts } from './build/save-parts.ts';
import { noParts } from './build/world.ts';
import type { PartMap } from './build/world.ts';
import { isKnownCell } from './cell.ts';
import { readCode, writeCode } from './code.ts';
import type { Part } from './edit.ts';
import { LAYERS, moveIndex, newGrid, PLOT_SIZES, resizeGrid, roomierSize, START_SIZE } from './grid.ts';
import { cellOfMark, MARK_COUNT } from './guide.ts';
import type { Grid } from './grid.ts';
import type { Side } from './routes.ts';

export const SCHEMA_VERSION = 1;
export const SETTINGS_KEY = 'seven-days-companion';
export const designKey = (id: string): string => `${SETTINGS_KEY}.design.${id}`;

/** A place to fight from on horde night. */
export interface CombatSpot {
	name: string;
	/** The cell of the feet. */
	index: number;
}

/** A base on one horde day. The days of one base have the same `line`, and each day has its own blocks. */
export interface Design {
	id: string;
	line: string;
	/** The day of the blood moon that it is for. */
	day: number;
	name: string;
	/** The design that this one is a fork of. Null for a first base. */
	forkOf: string | null;
	/** What this day adds. */
	note: string;
	/** True when the build guide must not count on the base of the day before. */
	startsEmpty: boolean;
	grid: Grid;
	/** The parts that made the blocks. A base from before version 0.4.0 has none. */
	parts: PartMap;
	spots: CombatSpot[];
	/** The place in `spots` where the player stands, so the zombies come here. */
	spotAt: number;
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
	/** How fast the view turns in walk mode. 1 is normal. */
	lookSpeed: number;
	designIds: string[];
	openId: string | null;
	parts: Part[];
}

export const TRIP_SIZES = [20, 40, 80, 9999] as const;
export const LOOK_SPEEDS = { least: 0.3, most: 2.5 };
export const MAX_NAME = 50;
export const MAX_NOTE = 200;
export const MAX_SPOTS = 6;
export const MAX_DAY = 9999;

/** The cell where the player stands. Null when there is no spot yet. */
export const standOf = (design: Pick<Design, 'spots' | 'spotAt'>): number | null => design.spots[design.spotAt]?.index ?? null;

export const newSettings = (): Settings => ({ theme: 'system', data: structuredClone(DEFAULT_DATA), tripSize: 40, lookSpeed: 1, designIds: [], openId: null, parts: [] });

export function newDesign(id: string, name: string, grid: Grid = newGrid(START_SIZE)): Design {
	return { id, line: id, day: 7, name, forkOf: null, note: '', startsEmpty: false, grid, parts: noParts(grid), spots: [], spotAt: 0, sides: [2], corner: 0, facing: 0, gathered: [0, 0, 0, 0], marks: new Set(), changedAt: 0 };
}

export function writeDesign(design: Design): string {
	const { grid, parts, marks, ...plain } = design;
	return JSON.stringify({ schemaVersion: SCHEMA_VERSION, ...plain, code: writeCode(grid), parts: writeParts(parts), marks: [...marks] });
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
	const savedGrid = readCode(saved.code);
	if (!savedGrid) return null;
	const isOld = saved.code.startsWith('1.');
	const grid = isOld ? resizeGrid(savedGrid, roomierSize(savedGrid.size)).grid : savedGrid;
	const place = (index: number): number => (isOld ? moveIndex(index, savedGrid.size, grid.size)! : index);
	const start = newDesign(saved.id, cleanName(saved.name, 'Untitled base'), grid);
	const sides = listOf(saved.sides).filter((side): side is Side => isWhole(side, 4));
	const spots = readSpots(saved, savedGrid.cells.length).map((spot) => ({ ...spot, index: place(spot.index) }));
	const marks = listOf(saved.marks).filter((mark): mark is number => isWhole(mark, MARK_COUNT) && cellOfMark(mark) < savedGrid.cells.length);
	return {
		...start,
		parts: readParts(saved.parts, grid),
		line: typeof saved.line === 'string' ? saved.line : start.line,
		day: Math.max(1, wholeOr(saved.day, MAX_DAY + 1, start.day)),
		forkOf: typeof saved.forkOf === 'string' ? saved.forkOf : null,
		note: typeof saved.note === 'string' ? saved.note.slice(0, MAX_NOTE) : '',
		startsEmpty: saved.startsEmpty === true,
		spots,
		spotAt: wholeOr(saved.spotAt, Math.max(1, spots.length), 0),
		sides: sides.length ? [...new Set(sides)] : start.sides,
		corner: wholeOr(saved.corner, 4, 0),
		facing: wholeOr(saved.facing, 4, 0),
		gathered: start.gathered.map((_, material) => wholeOr(listOf(saved.gathered)[material], 1e9, 0)),
		marks: new Set(marks.map((mark) => mark - cellOfMark(mark) + place(cellOfMark(mark)))),
		changedAt: wholeOr(saved.changedAt, Number.MAX_SAFE_INTEGER, 0),
	};
}

function readSpots(saved: Loose, cells: number): CombatSpot[] {
	const spots = listOf(saved.spots) as (Partial<CombatSpot> | null)[];
	return spots.flatMap((spot) => (spot && isWhole(spot.index, cells) ? [{ name: cleanName(spot.name, 'Spot'), index: spot.index }] : [])).slice(0, MAX_SPOTS);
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
		lookSpeed: typeof saved.lookSpeed === 'number' && saved.lookSpeed >= LOOK_SPEEDS.least && saved.lookSpeed <= LOOK_SPEEDS.most ? saved.lookSpeed : settings.lookSpeed,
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
	data.meleeReach = numberOr(saved.meleeReach, 1, data.meleeReach);
	data.hordeEvery = Math.round(numberOr(saved.hordeEvery, 1, data.hordeEvery));
	const ranges = (saved.ranges ?? {}) as Loose;
	for (const { id, hasRange } of FITTINGS) if (hasRange) data.ranges[id] = numberOr(ranges[id], 0, 0);
	return data;
}

const MAX_PART_SIZE = PLOT_SIZES[3];

function isPart(value: unknown): value is Part {
	const part = value as Part | null;
	if (!part || typeof part.name !== 'string' || !Array.isArray(part.cells)) return false;
	if (![part.width, part.depth].every((side) => isWhole(side, MAX_PART_SIZE + 1) && side > 0) || !isWhole(part.height, LAYERS + 1)) return false;
	return part.cells.length === part.width * part.depth * part.height && part.cells.every((cell) => typeof cell === 'number' && isKnownCell(cell, { materials: 4, shapes: SHAPES.length, fittings: FITTINGS.length }));
}
