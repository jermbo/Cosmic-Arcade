// Grows up. Each horde adds one storey on top, and half a turn of the path around it.
import { CONCRETE, COBBLESTONE, lowWall, STEEL, WOOD } from '../sample-kit.ts';
import type { Sample } from '../sample-kit.ts';
import { POLE } from '../../config/blocks.ts';
import type { Site } from '../site.ts';

const HALF_WIDTH = 3;
/** The path runs right against the wall. */
const PATH = HALF_WIDTH + 1;
const STOREY = 4;

/** Four walls, a floor on top with a low wall, and a ladder up. It closes the old way in. */
function storey(site: Site, z: number) {
	site.walls([-HALF_WIDTH, -HALF_WIDTH, z], [HALF_WIDTH, HALF_WIDTH, z + 2]);
	site.fill([-HALF_WIDTH, -HALF_WIDTH, z + 3], [HALF_WIDTH, HALF_WIDTH, z + 3]);
	lowWall(site, HALF_WIDTH, z + STOREY);
	site.clear([0, 0, z], [0, 0, z + 3]);
	site.fit('ladder', [0, 0, z], [0, 0, z + 3]);
}

/** Bars at eye height on the two sides that the path passes. `side` is 1 for right and front, -1 for left and back. */
function windows(site: Site, z: number, x: number, y: number) {
	site.fill([x * HALF_WIDTH, -2, z + 1], [x * HALF_WIDTH, 2, z + 1], site.block(POLE));
	site.fill([-2, y * HALF_WIDTH, z + 1], [2, y * HALF_WIDTH, z + 1], site.block(POLE));
}

/** Half a turn, from the right side over the back to the left side, or on from there over the front. */
function halfTurn(site: Site, z: number, from: 1 | -1) {
	const [near, far] = [from * PATH, -from * PATH];
	site.path([[near, 0, z], [near, -near, z], [far, -near, z + STOREY], [far, 0, z + STOREY], [far + from, 0, z + STOREY]]);
}

export const corkscrew: Sample = {
	id: 'corkscrew',
	name: 'Corkscrew',
	group: 'Journey',
	about: 'Grows up. Each horde gets one more storey and half a turn of path around the outside. The tower holds the path, so it needs almost no pillars.',
	riff: 'Make each storey one block smaller. Or turn the path the other way halfway up.',
	size: 41,
	days: [
		{
			day: 7,
			note: 'One wood storey with no door at all. The only way in is the ramp, and it ends next to you.',
			build(site) {
				site.material = WOOD;
				storey(site, 0);
				site.path([[PATH, 14, 0], [PATH, PATH, STOREY], [PATH, 0, STOREY], [HALF_WIDTH, 0, STOREY]]);
				site.fit('storage', [-2, 2, 0]);
				site.fit('bed', [2, 2, 0]);
			},
			spots: [{ name: 'Roof', at: [2, 2, STOREY] }],
		},
		{
			day: 14,
			note: 'Cobblestone and a second storey. The old way in is a wall now, and zombies go around the back. You hit them through the bars.',
			build(site) {
				site.upgrade(COBBLESTONE);
				storey(site, STOREY);
				windows(site, STOREY, 1, -1);
				halfTurn(site, STOREY, 1);
				site.fit('workstation', [-2, 2, STOREY]);
			},
			spots: [{ name: 'Back window', at: [1, -2, STOREY] }, { name: 'Roof', at: [2, 2, STOREY * 2] }],
		},
		{
			day: 21,
			note: 'Concrete and a third storey. They have gone all the way around now. Spikes wait for the ones that fall 12 blocks.',
			build(site) {
				site.upgrade(CONCRETE);
				storey(site, STOREY * 2);
				windows(site, STOREY * 2, -1, 1);
				halfTurn(site, STOREY * 2, -1);
				site.fit('spikes', [-7, -7, 0], [7, -5, 0]);
				site.fit('spikes', [-7, -4, 0], [-5, 7, 0]);
			},
			spots: [{ name: 'Front window', at: [-1, 2, STOREY * 2] }, { name: 'Old back window', at: [1, -2, STOREY] }],
		},
		{
			day: 28,
			note: 'A fourth storey, and a blade trap at each outer corner. Each zombie has to pass all of them.',
			build(site) {
				storey(site, STOREY * 3);
				windows(site, STOREY * 3, 1, -1);
				halfTurn(site, STOREY * 3, 1);
				for (const [x, y, z] of [[1, -1, 4], [-1, 1, 8], [1, -1, 12]]) {
					site.put([x * (PATH + 1), y * PATH, z - 1]);
					site.fit('blade-trap', [x * (PATH + 1), y * PATH, z]);
				}
				site.fit('generator', [-2, -2, 0]);
			},
			spots: [{ name: 'Back window', at: [1, -2, STOREY * 3] }, { name: 'Old front window', at: [-1, 2, STOREY * 2] }],
		},
		{
			day: 35,
			note: 'Steel at the bottom, where a horde hits first, and a crown with four turrets, 20 blocks up.',
			build(site) {
				site.upgrade(STEEL, ([, , z]) => z < STOREY * 2);
				site.material = CONCRETE;
				const top = STOREY * 5;
				storey(site, STOREY * 4);
				windows(site, STOREY * 4, -1, 1);
				halfTurn(site, STOREY * 4, -1);
				for (const x of [-HALF_WIDTH, HALF_WIDTH]) for (const y of [-HALF_WIDTH, HALF_WIDTH]) site.fill([x, y, top], [x, y, top + 2]);
				site.material = STEEL;
				site.fill([-PATH, -PATH, top + 3], [PATH, PATH, top + 3]);
				for (const x of [-PATH, PATH]) for (const y of [-PATH, PATH]) site.fit('turret', [x, y, top + 4], [x, y, top + 4], y > 0 ? 2 : 0);
				site.fit('battery', [-2, 2, STOREY * 4]);
			},
			spots: [{ name: 'Front window', at: [-1, 2, STOREY * 4] }, { name: 'Old back window', at: [1, -2, STOREY * 3] }],
		},
	],
};
