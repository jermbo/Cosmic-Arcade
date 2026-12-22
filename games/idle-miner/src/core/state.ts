// A fresh game: its planets, machines and ships, at the start or after a nova.

import type { CrewId } from '../content/crew.ts';
import { PART_IDS, PART_MODE_DEFAULT } from '../content/parts.ts';
import type { PartId, PartMode } from '../content/parts.ts';
import type { MachineType } from '../content/machines.ts';
import { NOVA_KIT } from '../content/nova.ts';
import { PLANETS } from '../content/planets.ts';
import { RESEARCH } from '../content/research.ts';
import type { ResearchId } from '../content/research.ts';
import type { Dir } from './direction.ts';
import type { Game, Machine, PlanetState, Settings, Ship } from './game.ts';
import { CENTER_PLOT, MAX_CELLS, cellIdx } from './grid.ts';
import { MAP_VERSION } from './planet-map.ts';
import { KIND_VERSION } from './items.ts';
import { layPad, padCells } from './pads.ts';
import { hasPower, startUnlocks, statAdd } from './effects.ts';

export function makeShip(): Ship {
	return { ph: 0, t: 0, cargo: [], wait: 0 };
}

export function makeMachine(t: MachineType, d: Dir): Machine {
	return { t, d, lv: 1, inb: [], out: [], prog: 0, job: false, items: [] };
}

export function makePlanet(index: number, unlocked: boolean, extraShips: number): PlanetState {
	const cells: (Machine | null)[] = new Array(MAX_CELLS).fill(null);
	const [px, py] = PLANETS[index].pad;
	const pads = [layPad(cells, cellIdx(px, py))];
	const ships: Ship[] = [];
	for (let i = 0; i < 1 + extraShips; i++) ships.push(makeShip());
	return { unlocked, cells, pads, ships, up: { ships: 0, speed: 0, cargo: 0 }, built: {}, plots: [CENTER_PLOT] };
}

export function defaultSettings(): Settings {
	return { sfx: 0.8, music: 0.5, vibrate: true, reduceMotion: false };
}

/** After a nova only Cinder is open, so working crew go back there. */
function crewHome(at: Partial<Record<CrewId, number>>) {
	const out: Partial<Record<CrewId, number>> = {};
	for (const id of Object.keys(at) as CrewId[]) if (at[id] !== undefined) out[id] = 0;
	return out;
}

/** Each research at level 0. */
export function noResearch(): Record<ResearchId, number> {
	return Object.fromEntries(Object.keys(RESEARCH).map((id) => [id, 0])) as Record<ResearchId, number>;
}

/** Each part at one value. */
export function partsOf<T>(v: T): Record<PartId, T> {
	return Object.fromEntries(PART_IDS.map((id) => [id, v])) as Record<PartId, T>;
}

export function newGame(keep?: Game): Game {
	const perks = keep ? keep.perks : {};
	const tree = keep ? keep.tree.slice() : [];
	// A new run has no research yet, so only the perks and the skill tree count.
	const owned = { research: noResearch(), perks, tree };
	const extra = statAdd(owned, 'extraShips');
	const g: Game = {
		v: 1,
		map: MAP_VERSION,
		credits: statAdd(owned, 'startCredits') + (keep ? keep.stardust * NOVA_KIT : 0),
		runEarned: 0,
		stardust: keep ? keep.stardust : 0,
		perks,
		crew: keep ? { ...keep.crew } : {},
		crewAt: keep ? crewHome(keep.crewAt) : {},
		slots: keep ? keep.slots : 0,
		research: noResearch(),
		parts: partsOf(0),
		partMode: keep ? { ...keep.partMode } : partsOf<PartMode>(PART_MODE_DEFAULT),
		tree,
		blasted: keep ? keep.blasted.map((a) => a.slice()) : PLANETS.map(() => []),
		worn: keep ? keep.worn.map((w) => ({ ...w })) : PLANETS.map(() => ({})),
		kinds: KIND_VERSION,
		planets: PLANETS.map((_, i) => makePlanet(i, i === 0, extra)),
		goals: [],
		unlocks: [],
		stats: keep ? keep.stats : { taps: 0, shipped: 0, flights: 0, playTime: 0, resets: 0, allEarned: 0 },
		settings: keep ? keep.settings : defaultSettings(),
		tutorial: keep ? 99 : 0,
		beaconLit: keep ? keep.beaconLit : false,
		peakIncome: 0,
		savedAt: Date.now(),
	};
	if (keep && hasPower(owned, 'keepFactory')) {
		const old = keep.planets[0];
		const p = g.planets[0];
		// The layout comes back at level 1. Kept machines keep their count for prices. Pads stay where they were.
		p.cells = old.cells.map((m) => (m && m.t !== 'pad' ? makeMachine(m.t, m.d) : null));
		p.pads = [];
		for (const pd of old.pads.slice(0, p.ships.length)) {
			if (padCells(pd.at).every((c) => !p.cells[c])) p.pads.push(layPad(p.cells, pd.at));
		}
		if (!p.pads.length) {
			const [px, py] = PLANETS[0].pad;
			for (const c of padCells(cellIdx(px, py))) p.cells[c] = null;
			p.pads.push(layPad(p.cells, cellIdx(px, py)));
		}
		p.built = { ...old.built };
		p.plots = old.plots.slice();
	}
	if (keep) g.unlocks.push(...startUnlocks(owned));
	return g;
}
