// Grows down, and later up. Digging costs time and no materials, and nobody breaks through earth here.
import { COBBLESTONE, CONCRETE, STEEL, WOOD } from '../sample-kit.ts';
import type { Sample } from '../sample-kit.ts';
import { POLE } from '../../config/blocks.ts';
import type { Site } from '../site.ts';

/** The island of earth in the middle that stays. */
const ISLAND = 2;
/** The path runs against the island. */
const PATH = ISLAND + 1;
const STOREY = 4;

/** Digs a square ring around the island, between two distances from the middle. */
function digRing(site: Site, near: number, far: number, bottom: number, top = -1) {
	site.clear([-far, near, bottom], [far, far, top]);
	site.clear([-far, -far, bottom], [far, -near, top]);
	site.clear([-far, 1 - near, bottom], [-near, near - 1, top]);
	site.clear([near, 1 - near, bottom], [far, near - 1, top]);
}

/** A room with bars all around, so you look down on every side. It also closes the old way in. */
function cage(site: Site, z: number) {
	site.walls([-ISLAND, -ISLAND, z], [ISLAND, ISLAND, z + 2], site.block(POLE));
	for (const x of [-ISLAND, ISLAND]) for (const y of [-ISLAND, ISLAND]) site.fill([x, y, z], [x, y, z + 2]);
	site.fill([-ISLAND, -ISLAND, z + 3], [ISLAND, ISLAND, z + 3]);
}

function ladderUp(site: Site, z: number) {
	site.clear([-1, -1, z], [-1, -1, z + 3]);
	site.fit('ladder', [-1, -1, z], [-1, -1, z + 3]);
}

export const sinkhole: Sample = {
	id: 'sinkhole',
	name: 'The Sinkhole',
	group: 'Journey',
	about: 'Grows down. A shovel does the work: zombies drop into the hole and must climb around your island to get to you. The cheapest of the five.',
	riff: 'Dig it wider for a longer way up. Or leave out the ramp on one side.',
	size: 41,
	days: [
		{
			day: 7,
			note: 'Dig 3 deep around an island of 5 by 5, and put a wood cage on it. The ramp starts on the far side.',
			build(site) {
				site.material = WOOD;
				digRing(site, PATH, 5, -3);
				cage(site, 0);
				site.path([[-PATH, -PATH, -3], [PATH, -PATH, 0], [PATH, 0, 0], [ISLAND, 0, 0]]);
				site.fit('storage', [-1, 1, 0]);
			},
			spots: [{ name: 'Cage', at: [0, 0, 0] }],
		},
		{
			day: 14,
			note: 'Dig 2 deeper, and wider. The ramp gets a longer start at the bottom. All that you had stays where it is.',
			build(site) {
				site.upgrade(COBBLESTONE);
				digRing(site, PATH, 5, -5, -4);
				digRing(site, 6, 7, -3);
				// The old ramp stood on earth that is gone now, so it gets a floor of its own.
				site.path([[-PATH, PATH, -5], [-PATH, -PATH, -3], [PATH, -PATH, 0]]);
			},
			spots: [{ name: 'Cage', at: [0, 0, 0] }],
		},
		{
			day: 21,
			note: 'Dig 7 deep, with steps of earth down to the bottom. The path now goes around three sides. Spikes on the floor.',
			build(site) {
				site.upgrade(CONCRETE);
				digRing(site, PATH, 5, -7, -6);
				digRing(site, 6, 7, -5, -4);
				digRing(site, 8, 9, -3);
				site.path([[PATH, PATH, -7], [-PATH, PATH, -5], [-PATH, -PATH, -3]]);
				for (const side of [-5, 5]) {
					site.fit('spikes', [-5, side, -7], [5, side, -7]);
					site.fit('spikes', [side, -4, -7], [side, 4, -7]);
				}
			},
			spots: [{ name: 'Cage', at: [0, 0, 0] }],
		},
		{
			day: 28,
			note: 'The hole is as deep as it gets, so now it grows up: a second cage, and half a turn of path to its floor.',
			build(site) {
				cage(site, 0);
				cage(site, STOREY);
				ladderUp(site, 0);
				site.path([[PATH, 0, 0], [PATH, PATH, 0], [-PATH, PATH, STOREY], [-PATH, 0, STOREY], [-ISLAND, 0, STOREY]]);
			},
			spots: [{ name: 'Top cage', at: [0, 0, STOREY] }, { name: 'First cage', at: [1, 1, 0] }],
		},
		{
			day: 35,
			note: 'A third cage. From here to the bottom is a drop of 15 blocks. Steel, turrets on the roof and blade traps on the path.',
			build(site) {
				site.upgrade(STEEL, ([x, y]) => Math.max(Math.abs(x), Math.abs(y)) <= ISLAND);
				cage(site, STOREY);
				cage(site, STOREY * 2);
				ladderUp(site, STOREY);
				site.path([[-PATH, 0, STOREY], [-PATH, -PATH, STOREY], [PATH, -PATH, STOREY * 2], [PATH, 0, STOREY * 2], [ISLAND, 0, STOREY * 2]]);
				const roof = STOREY * 3;
				for (const x of [-ISLAND, ISLAND]) for (const y of [-ISLAND, ISLAND]) site.fit('turret', [x, y, roof], [x, y, roof], y > 0 ? 2 : 0);
				for (const [x, y, z] of [[PATH + 1, PATH, 0], [-PATH - 1, -PATH, STOREY]]) {
					site.put([x, y, z - 1]);
					site.fit('blade-trap', [x, y, z]);
				}
				site.fit('generator', [1, -1, 0]);
			},
			spots: [{ name: 'Top cage', at: [0, 0, STOREY * 2] }, { name: 'First cage', at: [1, 1, 0] }],
		},
	],
};
