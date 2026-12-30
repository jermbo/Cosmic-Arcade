// The save: what goes in localStorage and in an export file. It holds the player's farms and never the game data.
import type { BundleSet, Farm, Route } from './farm.ts';
import { MAX_GOLD, MAX_SEEDS, newPlan } from './plan.ts';
import type { Plan } from './plan.ts';
import { DAYS_IN_SEASON } from './seasons.ts';
import { inOrder } from './skills.ts';
import { SEASONS } from './types.ts';
import type { Season } from './types.ts';

export const SAVE_KEY = 'stardew-companion';
export const SCHEMA_VERSION = 1;

/** "system" follows the light or dark setting of the phone. */
export type Theme = 'system' | 'light' | 'dark';

/** The instrument of the taps, or no sound. */
export const SOUNDS = ['keys', 'kalimba', 'wood', 'off'] as const;
export type Sound = (typeof SOUNDS)[number];

export type Save = {
	schemaVersion: typeof SCHEMA_VERSION;
	activeFarm: string | null;
	farms: Farm[];
	/** The planting plan of each farm, by its ID. NO_FARM holds the one of a player with no farm yet. */
	plans: Record<string, Plan>;
	settings: { theme: Theme; season: Season; sound: Sound };
};

export const NO_FARM = 'none';

export type Checked = { ok: true; save: Save } | { ok: false; problem: string };
type Json = Record<string, unknown>;

/** Each entry turns a save of that version into the next version. Add one when SCHEMA_VERSION goes up. */
const MIGRATIONS: Record<number, (save: Json) => Json> = {};

export function newSave(): Save {
	return { schemaVersion: SCHEMA_VERSION, activeFarm: null, farms: [], plans: {}, settings: { theme: 'system', season: 'spring', sound: 'keys' } };
}

/** Reads the text of a save, brings it up to date and checks every part. */
export function readSave(text: string): Checked {
	let raw: unknown;
	try {
		raw = JSON.parse(text);
	} catch {
		return fail('This is not a JSON file.');
	}
	if (!isObject(raw) || !Number.isInteger(raw.schemaVersion)) return fail('This file is not from Stardew Companion.');
	if ((raw.schemaVersion as number) > SCHEMA_VERSION) return fail('This file is from a newer version of the app. Update the app first.');
	const migrated = migrate(raw);
	return migrated ? checkSave(migrated) : fail('This file is from a version that the app does not know.');
}

export function migrate(save: Json): Json | null {
	let current = save;
	for (let version = save.schemaVersion as number; version < SCHEMA_VERSION; version++) {
		const step = MIGRATIONS[version];
		if (!step) return null;
		current = { ...step(current), schemaVersion: version + 1 };
	}
	return current;
}

function checkSave(raw: Json): Checked {
	if (!Array.isArray(raw.farms)) return fail('The list of farms is missing.');
	const farms: Farm[] = [];
	for (const [at, entry] of raw.farms.entries()) {
		const farm = readFarm(entry);
		if (!farm) return fail(`Farm ${at + 1} in this file is damaged.`);
		farms.push(farm);
	}
	if (new Set(farms.map((farm) => farm.id)).size !== farms.length) return fail('Two farms in this file have the same ID.');

	const fresh = newSave();
	const settings = isObject(raw.settings) ? raw.settings : {};
	return {
		ok: true,
		save: {
			schemaVersion: SCHEMA_VERSION,
			activeFarm: farms.some((farm) => farm.id === raw.activeFarm) ? (raw.activeFarm as string) : (farms[0]?.id ?? null),
			farms,
			plans: readPlans(raw.plans),
			settings: {
				theme: isOneOf(settings.theme, ['system', 'light', 'dark'] as const) ? settings.theme : fresh.settings.theme,
				season: isOneOf(settings.season, SEASONS) ? settings.season : fresh.settings.season,
				sound: isOneOf(settings.sound, SOUNDS) ? settings.sound : fresh.settings.sound,
			},
		},
	};
}

/** Copies only the parts that the app knows, so nothing else in a file gets into the save. */
function readFarm(raw: unknown): Farm | null {
	if (!isObject(raw) || !isObject(raw.remix)) return null;
	const { id, name, route, bundleSet, done, jojaDone } = raw;
	const { bundles, items } = raw.remix;
	if (typeof id !== 'string' || !id || typeof name !== 'string' || !name.trim()) return null;
	if (!isOneOf<Route>(route, ['community', 'joja']) || !isOneOf<BundleSet>(bundleSet, ['standard', 'remixed'])) return null;
	if (!isTextList(bundles) || !isListMap(items) || !isListMap(done) || !isTextList(jojaDone)) return null;
	return { id, name, route, bundleSet, remix: { bundles, items }, done, jojaDone };
}

/** A plan is quick to make again, so a damaged part starts fresh and does not stop the save. */
function readPlans(raw: unknown): Record<string, Plan> {
	if (!isObject(raw)) return {};
	return Object.fromEntries(Object.entries(raw).flatMap(([farmId, plan]) => (isObject(plan) ? [[farmId, readPlan(plan)]] : [])));
}

function readPlan({ day, gold, room, isLaterYear, hasDesert, skills, seeds, speedGros }: Json): Plan {
	const fresh = newPlan();
	const seasons = isObject(seeds) ? seeds : {};
	const speeds = isObject(speedGros) ? speedGros : {};
	return {
		day: isCount(day, DAYS_IN_SEASON) && day > 0 ? day : fresh.day,
		gold: isCount(gold, MAX_GOLD) ? gold : fresh.gold,
		room: isCount(room, MAX_SEEDS) && room > 0 ? room : fresh.room,
		isLaterYear: isLaterYear === true,
		hasDesert: hasDesert === true,
		skills: Array.isArray(skills) ? inOrder(skills) : [],
		seeds: Object.fromEntries(SEASONS.map((season) => [season, readCounts(seasons[season])])),
		speedGros: Object.fromEntries(SEASONS.map((season) => [season, readChoices(speeds[season])])),
	};
}

function readChoices(raw: unknown): Record<string, string> {
	if (!isObject(raw)) return {};
	return Object.fromEntries(Object.entries(raw).filter((entry): entry is [string, string] => typeof entry[1] === 'string'));
}

function readCounts(raw: unknown): Record<string, number> {
	if (!isObject(raw)) return {};
	return Object.fromEntries(Object.entries(raw).filter((entry): entry is [string, number] => isCount(entry[1], MAX_SEEDS) && entry[1] > 0));
}

/** Adds the farms of a file. A farm that is already here gets the version from the file. */
export function mergeFarms(current: Save, added: Save): Save {
	const newIds = new Set(added.farms.map((farm) => farm.id));
	const farms = [...current.farms.filter((farm) => !newIds.has(farm.id)), ...added.farms];
	return { ...current, farms, plans: { ...current.plans, ...added.plans }, activeFarm: current.activeFarm ?? added.activeFarm };
}

function fail(problem: string): Checked {
	return { ok: false, problem };
}

function isObject(value: unknown): value is Json {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isCount(value: unknown, most: number): value is number {
	return Number.isInteger(value) && (value as number) >= 0 && (value as number) <= most;
}

function isTextList(value: unknown): value is string[] {
	return Array.isArray(value) && value.every((entry) => typeof entry === 'string');
}

function isListMap(value: unknown): value is Record<string, string[]> {
	return isObject(value) && Object.values(value).every(isTextList);
}

function isOneOf<T extends string>(value: unknown, options: readonly T[]): value is T {
	return options.includes(value as T);
}
