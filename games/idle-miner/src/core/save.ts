// Save and load a game: on the device, as a code to copy, and the repair of old saves.

import { CREW, CREW_MAX } from '../content/crew.ts';
import type { CrewId } from '../content/crew.ts';
import { BLAST_COST, BLAST_GROWTH } from '../content/land.ts';
import { MACHINES } from '../content/machines.ts';
import { PARTS, PART_IDS, PART_MODES } from '../content/parts.ts';
import type { PartId, PartMode } from '../content/parts.ts';
import { TREE_IDS } from '../content/tree.ts';
import type { TreeId } from '../content/tree.ts';
import type { MachineType } from '../content/machines.ts';
import { SLOT_COSTS } from '../content/nova.ts';
import { PERKS } from '../content/perks.ts';
import type { PerkId } from '../content/perks.ts';
import { PLANETS } from '../content/planets.ts';
import { RESEARCH } from '../content/research.ts';
import type { ResearchId } from '../content/research.ts';
import type { Dir } from './direction.ts';
import { upgradeCost } from './prices.ts';
import { TILE_ROCK, isOreTile } from './tiles.ts';
import { KIND_VERSION, kindFromV1 } from './items.ts';
import { layPad, padCells } from './pads.ts';
import type { BeltItem, Game, Machine, Pad, PlanetState, Ship, Stats } from './game.ts';
import { CENTER_PLOT, MAX_CELLS, cellIdx, cellX, cellY, inPlay } from './grid.ts';
import { MAP_VERSION, baseTilesOf, tilesOf } from './planet-map.ts';
import { defaultSettings, makeMachine, makePlanet, makeShip, newGame } from './state.ts';

/** What a layout cost to build, for paying it back. */
function layoutRefund(pi: number, cells: (Machine | null)[]): number {
	const value = PLANETS[pi].value;
	const count: Partial<Record<MachineType, number>> = {};
	let total = 0;
	for (const m of cells) {
		if (!m || m.t === 'pad') continue;
		const def = MACHINES[m.t];
		const n = count[m.t] ?? 0;
		count[m.t] = n + 1;
		total += m.t === 'belt' ? def.cost * value : def.cost * value * Math.pow(def.growth, n);
		for (let lv = 1; lv < (m.lv || 1); lv++) total += upgradeCost(m.t, lv, value);
	}
	return Math.ceil(total);
}

/** Moves a save onto the current maps: machines that no longer fit and blasts on cells that are no longer rock are paid back. */
function fitToMap(g: Game) {
	for (let pi = 0; pi < PLANETS.length; pi++) {
		const tiles = baseTilesOf(pi);
		const value = PLANETS[pi].value;
		const kept: number[] = [];
		g.blasted[pi].forEach((c, n) => {
			if (tiles[c] === TILE_ROCK) kept.push(c);
			else g.credits += Math.ceil(BLAST_COST * value * Math.pow(BLAST_GROWTH, n));
		});
		g.blasted[pi] = kept;
		const now = tilesOf(pi, kept);
		const worn: Record<number, number> = {};
		for (const [c, n] of Object.entries(g.worn[pi])) if (tiles[Number(c)] === TILE_ROCK) worn[Number(c)] = n;
		g.worn[pi] = worn;
		const p = g.planets[pi];
		// A pad on a new rock is lifted, so the player can place it again.
		p.pads = p.pads.filter((pd, n) => {
			if (n === 0 || padCells(pd.at).every((c) => now[c] !== TILE_ROCK)) return true;
			for (const c of padCells(pd.at)) p.cells[c] = null;
			p.pads[0].items.push(...pd.items);
			return false;
		});
		const bad = new Set<number>();
		p.cells.forEach((m, c) => {
			if (!m || m.t === 'pad') return;
			if (m.t === 'grinder' ? now[c] !== TILE_ROCK : now[c] === TILE_ROCK || (m.t === 'drill' && !isOreTile(now[c]))) bad.add(c);
		});
		for (const c of [...bad]) {
			const link = p.cells[c]?.link;
			if (link !== undefined) bad.add(link);
		}
		const removed: Machine[] = [];
		for (const c of bad) {
			const m = p.cells[c];
			if (!m || m.t === 'pad') continue;
			removed.push(m);
			p.cells[c] = null;
			p.built[m.t] = Math.max(0, (p.built[m.t] ?? 0) - 1);
		}
		g.credits += layoutRefund(pi, removed);
	}
	g.map = MAP_VERSION;
}

const KEY = 'idle-orbit-save-v1';
/** The game's first name. Saves made under it still load. */
const OLD_KEY = 'ore-drift-save-v1';

export function serialize(g: Game): string {
	const plain = {
		...g,
		planets: g.planets.map((p) => ({
			...p,
			cells: p.cells.map((m) => (m ? { t: m.t, d: m.d, lv: m.lv, inb: m.inb, out: m.out, prog: round(m.prog), job: m.job, kind: m.kind, items: m.items.map((i) => ({ k: i.k, p: round(i.p), e: i.e })), thru: m.thru?.length ? m.thru.map((i) => ({ k: i.k, p: round(i.p), e: i.e })) : undefined, link: m.link, end: m.end || undefined, recipe: m.recipe } : null)),
		})),
	};
	return JSON.stringify(plain);
}

const round = (n: number) => Math.round(n * 1000) / 1000;

// A bad number in a save (NaN, a string, a negative) would spread through the whole sim.
const amount = (v: unknown, d = 0) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : d);
const count = (v: unknown, d = 0) => Math.floor(amount(v, d));
const ints = (v: unknown) => (Array.isArray(v) ? v.filter(Number.isInteger) : []);
const strings = (v: unknown) => (Array.isArray(v) ? v.filter((s): s is string => typeof s === 'string') : []);
const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const isDir = (v: unknown): v is Dir => v === 0 || v === 1 || v === 2 || v === 3;

function cleanItems(v: unknown): BeltItem[] {
	if (!Array.isArray(v)) return [];
	return v.filter(isObj).map((i) => ({ k: count(i.k), p: Math.min(1, amount(i.p)), e: isDir(i.e) ? i.e : 0 }));
}

function cleanMachine(v: unknown): Machine | null {
	if (!isObj(v) || typeof v.t !== 'string' || !Object.hasOwn(MACHINES, v.t)) return null;
	const t = v.t as MachineType;
	const m = makeMachine(t, isDir(v.d) ? v.d : 0);
	m.lv = Math.min(MACHINES[t].maxLv, Math.max(1, count(v.lv, 1)));
	m.inb = ints(v.inb);
	m.out = ints(v.out);
	m.prog = Math.min(1, amount(v.prog));
	m.job = v.job === true;
	m.items = cleanItems(v.items);
	if (Number.isInteger(v.kind)) m.kind = v.kind as number;
	if (Array.isArray(v.thru)) m.thru = cleanItems(v.thru);
	if (Number.isInteger(v.link)) m.link = v.link as number;
	if (v.end === true) m.end = true;
	if (t === 'assembler') m.recipe = typeof v.recipe === 'string' && Object.hasOwn(PARTS, v.recipe) ? (v.recipe as PartId) : PART_IDS[0];
	return m;
}

/** Moves the item numbers of an old save to KIND_VERSION. */
function moveKinds(planets: PlanetState[]) {
	const items = (list: BeltItem[] | undefined) => list?.forEach((it) => (it.k = kindFromV1(it.k)));
	for (const p of planets) {
		for (const m of p.cells) {
			if (!m) continue;
			m.inb = m.inb.map(kindFromV1);
			m.out = m.out.map(kindFromV1);
			if (m.kind !== undefined) m.kind = kindFromV1(m.kind);
			items(m.items);
			items(m.thru);
		}
		for (const pd of p.pads) pd.items = pd.items.map(kindFromV1);
		for (const s of p.ships) s.cargo = s.cargo.map(kindFromV1);
	}
}

/**
 * Lays the pads of a save on its cells. Old saves had one pad of one cell, with its stock in `pad`.
 * A pad that does not fit is dropped (its ship waits at the first pad). What was under a pad is paid back.
 */
function cleanPads(pi: number, planet: PlanetState, src: Record<string, unknown>): Machine[] {
	const [px, py] = PLANETS[pi].pad;
	const first = cellIdx(px, py);
	const wanted: Pad[] = [];
	if (Array.isArray(src.pads)) {
		for (const v of src.pads) if (isObj(v) && Number.isInteger(v.at)) wanted.push({ at: v.at as number, items: ints(v.items) });
	}
	if (!wanted.length || wanted[0].at !== first) wanted.unshift({ at: first, items: ints(src.pad) });
	for (let c = 0; c < planet.cells.length; c++) if (planet.cells[c]?.t === 'pad') planet.cells[c] = null;
	const under: Machine[] = [];
	planet.pads = [];
	const taken = new Set<number>();
	for (const pd of wanted.slice(0, Math.max(1, planet.ships.length))) {
		const cells = padCells(pd.at);
		const fits = cells.every((c) => !taken.has(c) && inPlay(cellX(c), cellY(c), planet, pi) && Math.abs(cellX(c) - cellX(pd.at)) < 2 && Math.abs(cellY(c) - cellY(pd.at)) < 2);
		if (!fits && planet.pads.length) {
			planet.pads[0].items.push(...pd.items);
			continue;
		}
		for (const c of cells) {
			const m = planet.cells[c];
			if (m) {
				under.push(m);
				planet.built[m.t] = Math.max(0, (planet.built[m.t] ?? 0) - 1);
				// A bridge is one piece: its other end goes too.
				if (m.t === 'bridge' && m.link !== undefined && planet.cells[m.link]?.t === 'bridge') planet.cells[m.link] = null;
			}
			taken.add(c);
		}
		planet.pads.push(layPad(planet.cells, pd.at));
		planet.pads[planet.pads.length - 1].items = pd.items;
	}
	return under;
}

function cleanShip(v: unknown): Ship {
	const s = makeShip();
	if (!isObj(v)) return s;
	s.ph = v.ph === 1 || v.ph === 2 ? v.ph : 0;
	s.t = Math.min(1, amount(v.t));
	s.cargo = ints(v.cargo);
	s.wait = amount(v.wait);
	return s;
}

export function deserialize(text: string): Game | null {
	try {
		const raw = JSON.parse(text);
		if (!isObj(raw) || raw.v !== 1 || !Array.isArray(raw.planets)) return null;
		const rawPlanets: unknown[] = raw.planets;
		const g = newGame();
		g.credits = amount(raw.credits);
		g.runEarned = amount(raw.runEarned);
		g.stardust = count(raw.stardust);
		g.peakIncome = amount(raw.peakIncome);
		g.tutorial = count(raw.tutorial);
		g.beaconLit = raw.beaconLit === true;
		g.savedAt = Math.min(Date.now(), amount(raw.savedAt, Date.now()));
		g.goals = strings(raw.goals);
		g.unlocks = strings(raw.unlocks);
		const stats = isObj(raw.stats) ? raw.stats : {};
		for (const k of Object.keys(g.stats) as (keyof Stats)[]) g.stats[k] = amount(stats[k]);
		const perks = isObj(raw.perks) ? raw.perks : {};
		for (const id of Object.keys(PERKS) as PerkId[]) if (perks[id] === true) g.perks[id] = true;
		const crew = isObj(raw.crew) ? raw.crew : {};
		const crewAt = isObj(raw.crewAt) ? raw.crewAt : {};
		for (const id of Object.keys(CREW) as CrewId[]) {
			const lv = Math.min(CREW_MAX, count(crew[id]));
			if (lv > 0) g.crew[id] = lv;
			const at = crewAt[id];
			if (Number.isInteger(at) && (at as number) >= 0 && (at as number) < PLANETS.length) g.crewAt[id] = at as number;
		}
		g.slots = Math.min(SLOT_COSTS.length, count(raw.slots));
		const research = isObj(raw.research) ? raw.research : {};
		for (const id of Object.keys(g.research) as ResearchId[]) g.research[id] = Math.min(RESEARCH[id].max, count(research[id]));
		const parts = isObj(raw.parts) ? raw.parts : {};
		const partMode = isObj(raw.partMode) ? raw.partMode : {};
		for (const id of PART_IDS) {
			g.parts[id] = count(parts[id]);
			const mode = partMode[id];
			if (PART_MODES.includes(mode as PartMode)) g.partMode[id] = mode as PartMode;
		}
		g.tree = strings(raw.tree).filter((id): id is TreeId => TREE_IDS.includes(id as TreeId));
		const settings = isObj(raw.settings) ? raw.settings : {};
		const def = defaultSettings();
		g.settings = {
			sfx: Math.min(1, amount(settings.sfx, def.sfx)),
			music: Math.min(1, amount(settings.music, def.music)),
			vibrate: typeof settings.vibrate === 'boolean' ? settings.vibrate : def.vibrate,
			reduceMotion: typeof settings.reduceMotion === 'boolean' ? settings.reduceMotion : def.reduceMotion,
		};
		const blasted = Array.isArray(raw.blasted) ? raw.blasted : [];
		g.blasted = PLANETS.map((_, i) => ints(blasted[i]));
		const worn = Array.isArray(raw.worn) ? raw.worn : [];
		g.worn = PLANETS.map((_, i) => {
			const out: Record<number, number> = {};
			const w = worn[i];
			if (isObj(w)) for (const [c, n] of Object.entries(w)) if (Number.isInteger(Number(c)) && count(n) > 0) out[Number(c)] = count(n);
			return out;
		});
		g.planets = PLANETS.map((_, i) => {
			const base = makePlanet(i, i === 0, 0);
			const src = rawPlanets[i];
			if (!isObj(src) || !Array.isArray(src.cells)) return base;
			const up = isObj(src.up) ? src.up : {};
			const built = isObj(src.built) ? src.built : {};
			const planet: PlanetState = {
				...base,
				unlocked: i === 0 || src.unlocked === true,
				pads: base.pads,
				ships: Array.isArray(src.ships) && src.ships.length ? src.ships.map(cleanShip) : base.ships,
				up: { ships: count(up.ships), speed: count(up.speed), cargo: count(up.cargo) },
				built: {},
				cells: src.cells.map(cleanMachine),
			};
			for (const t of Object.keys(MACHINES) as MachineType[]) if (count(built[t]) > 0) planet.built[t] = count(built[t]);
			if (Array.isArray(src.plots) && src.cells.length === MAX_CELLS) {
				planet.plots = ints(src.plots);
				if (!planet.plots.includes(CENTER_PLOT)) planet.plots.unshift(CENTER_PLOT);
				g.credits += layoutRefund(i, cleanPads(i, planet, src));
				return planet;
			}
			// Saves from before land plots: the old map does not fit, so clear it and pay the machines back.
			g.credits += layoutRefund(i, planet.cells);
			g.blasted[i] = [];
			return { ...planet, cells: base.cells, built: {}, plots: base.plots };
		});
		if (raw.kinds !== KIND_VERSION) moveKinds(g.planets);
		g.kinds = KIND_VERSION;
		if (raw.map !== MAP_VERSION) fitToMap(g);
		return g;
	} catch {
		return null;
	}
}

/** Debug games must never touch the player's save. */
let saving = true;
export function stopSaving() {
	saving = false;
}

export function saveGame(g: Game) {
	if (!saving) return;
	g.savedAt = Date.now();
	try {
		localStorage.setItem(KEY, serialize(g));
	} catch {
		// Storage is full or blocked; the game keeps running.
	}
}

export function loadGame(): Game | null {
	try {
		const text = localStorage.getItem(KEY) ?? localStorage.getItem(OLD_KEY);
		return text ? deserialize(text) : null;
	} catch {
		return null;
	}
}

export function clearSave() {
	if (!saving) return;
	try {
		localStorage.removeItem(KEY);
		localStorage.removeItem(OLD_KEY);
	} catch {
		// Nothing to clear.
	}
}

/** Short text to copy out a save. */
export function exportSave(g: Game): string {
	return btoa(unescape(encodeURIComponent(serialize(g))));
}

/** A save code for what is on disk now, which is the last good state if the game broke since. */
export function exportStoredSave(): string | null {
	try {
		const text = localStorage.getItem(KEY) ?? localStorage.getItem(OLD_KEY);
		return text ? btoa(unescape(encodeURIComponent(text))) : null;
	} catch {
		return null;
	}
}

export function importSave(code: string): Game | null {
	try {
		return deserialize(decodeURIComponent(escape(atob(code.trim()))));
	} catch {
		return null;
	}
}
