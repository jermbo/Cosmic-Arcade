import { CONFIG } from '../config.ts';
import type { VehicleKind } from '../config.ts';
import type { LevelDef } from '../levels/types.ts';
import type { LanePath } from './lanes.ts';
import { hashText, makeRng } from './rng.ts';

/**
 * Rolls the traffic of a junction. The seed picks the vehicles, the gaps and the drivers,
 * and the junction file picks the style: how busy each lane is and which vehicles it has.
 * The same seed always gives the same traffic, so a retry is a fair second try.
 */

export interface RolledVehicle {
	kind: VehicleKind;
	/** Distance along the lane at the start. Not used for a vehicle that waits outside. */
	s: number;
	/** The driver goes at the speed of the lane times this. */
	pace: number;
	/** True when the driver does not brake for a wreck. */
	reckless: boolean;
	/** True when the vehicle catches fire and blows up after it is wrecked. */
	fiery: boolean;
}

export interface RolledLane {
	onRoad: RolledVehicle[];
	/** Vehicles that drive in after the first wreck. */
	reserve: RolledVehicle[];
	/** Random source for the gaps between the vehicles that drive in. */
	rng: () => number;
}

export interface RolledTraffic {
	lanes: RolledLane[];
	/** Where the lights are in their cycle at the start, from 0 to 1. */
	lightShift: number;
}

export function newSeed(): number {
	return Math.floor(Math.random() * 0xffffffff);
}

export function rollTraffic(level: LevelDef, lanes: LanePath[], seed: number): RolledTraffic {
	const tuning = CONFIG.traffic;
	const base = (hashText(level.id) ^ seed) >>> 0;
	const rng = makeRng(base);
	const between = (range: [number, number]): number => range[0] + (range[1] - range[0]) * rng();

	const driver = (kind: VehicleKind): RolledVehicle => ({
		kind,
		s: 0,
		pace: between(tuning.pace),
		reckless: rng() < tuning.reckless,
		fiery: rng() < CONFIG.carFire.share && (kind === 'car' || kind === 'van'),
	});

	/** Picks kinds for the lanes: the buses and tankers of the file, some more, and cars and vans for the rest. */
	const pickKinds = (counts: number[], open: number[]): VehicleKind[][] => {
		const all = lanes.flatMap((lane) => lane.def.vehicles);
		const vanShare = all.filter((k) => k === 'van').length / Math.max(1, all.filter((k) => k === 'van' || k === 'car').length);
		const kinds = counts.map((count) => Array.from({ length: count }, (): VehicleKind => (rng() < vanShare ? 'van' : 'car')));
		for (const kind of ['bus', 'tanker'] as const) {
			const listed = all.filter((k) => k === kind).length;
			const wanted = listed + Math.round(listed * tuning.extraBonus * rng());
			for (let i = 0; i < wanted; i++) {
				// Try a few places. A lane with no free place left is passed over.
				for (let tries = 0; tries < 20; tries++) {
					const list = kinds[open[Math.floor(rng() * open.length)]];
					const at = Math.floor(rng() * list.length);
					if (list.length === 0 || list[at] === 'bus' || list[at] === 'tanker') continue;
					list[at] = kind;
					break;
				}
			}
		}
		return kinds;
	};

	const density = level.density ?? tuning.density;
	const counts = lanes.map((lane) => Math.max(1, Math.round(lane.def.vehicles.length * density * (1 + (rng() * 2 - 1) * tuning.densitySpread))));
	const startCounts = counts.map((count, i) => (lanes[i].def.afterCrash ? 0 : count));
	const reserveCounts = counts.map((count, i) => (lanes[i].def.loop ? 0 : Math.round(count * tuning.reserve)));
	const every = lanes.map((_, i) => i);
	const startKinds = pickKinds(startCounts, every.filter((i) => startCounts[i] > 0));
	const reserveKinds = pickKinds(reserveCounts, every.filter((i) => reserveCounts[i] > 0));

	return {
		lanes: lanes.map((lane, i) => ({
			onRoad: placeAlong(startKinds[i].map(driver), lane.length, () => between(tuning.gapSpread), rng()),
			reserve: reserveKinds[i].map(driver),
			rng: makeRng((base + 7919 * (i + 1)) >>> 0),
		})),
		lightShift: rng(),
	};
}

/** Spreads vehicles along a lane with uneven gaps. It drops the last ones when the lane is full. */
function placeAlong(vehicles: RolledVehicle[], length: number, weight: () => number, shift: number): RolledVehicle[] {
	const room = (v: RolledVehicle): number => CONFIG.vehicles[v.kind].size[2] + CONFIG.traffic.minGap + 1.5;
	const list = [...vehicles];
	let needed = list.reduce((sum, v) => sum + room(v), 0);
	while (list.length > 1 && needed > length * 0.85) needed -= room(list.pop()!);
	if (list.length === 0) return list;

	const weights = list.map(weight);
	const total = weights.reduce((sum, w) => sum + w, 0);
	const free = length - needed;
	let at = shift * length;
	list.forEach((v, i) => {
		// Half of the room goes before the vehicle and half after it.
		v.s = (at + room(v) / 2) % length;
		at += room(v) + (free * weights[i]) / total;
	});
	return list;
}
