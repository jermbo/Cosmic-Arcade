// Grows out. Each horde cuts the bridge and puts a longer way around it.
import { COBBLESTONE, CONCRETE, LEGS, lowWall, platform, STEEL, WOOD } from '../sample-kit.ts';
import type { Sample } from '../sample-kit.ts';
import { HALF, POLE } from '../../config/blocks.ts';
import type { Site } from '../site.ts';

const TOP = 14;
const CENTER = 2;
const INNER = 5;
const MIDDLE = 9;
const OUTER = 13;
const RAMP_ROW = 17;

/** Takes a piece of the bridge out, with the pillars under it. */
function cut(site: Site, from: number, to: number) {
	site.clear([0, Math.min(from, to), 0], [0, Math.max(from, to), TOP - 1]);
}

/** A piece of bridge between two rings, on the front (1) or on the back (-1). */
function spoke(site: Site, side: 1 | -1, from: number, to: number) {
	site.path([[0, side * from, TOP], [0, side * to, TOP]]);
}

/** Half a ring from the front to the back, over the right (1) or the left (-1). */
function halfRing(site: Site, reach: number, side: 1 | -1) {
	site.path([[0, reach, TOP], [side * reach, reach, TOP], [side * reach, -reach, TOP], [0, -reach, TOP]]);
}

/** Closes the low wall of the platform where the old way came in. */
const closeWall = (site: Site, side: 1 | -1) => site.put([0, side * CENTER, TOP], site.block(HALF));

export const rings: Sample = {
	id: 'rings',
	name: 'Three rings',
	group: 'Journey',
	about: 'Grows out. You stand on one small platform in the middle, 14 blocks up. Each horde has to walk one more half ring around you, always in your sight.',
	riff: 'Give one ring a gap to jump. Or make the middle one the lowest.',
	size: 51,
	days: [
		{
			day: 7,
			note: 'A small platform, a ramp from the side and a bridge that is 15 blocks long. All wood.',
			build(site) {
				site.material = WOOD;
				platform(site, CENTER, TOP);
				lowWall(site, CENTER, TOP);
				site.path([[22, RAMP_ROW, 0], [0, RAMP_ROW, TOP], [0, CENTER, TOP]]);
				site.fit('storage', [-1, -1, TOP]);
			},
			spots: [{ name: 'Middle', at: [0, 0, TOP] }],
		},
		{
			day: 14,
			note: 'Take out two blocks of the bridge, and add half a ring. They now walk around you and come in from behind.',
			build(site) {
				site.upgrade(COBBLESTONE);
				cut(site, CENTER + 1, INNER - 1);
				closeWall(site, 1);
				halfRing(site, INNER, 1);
				spoke(site, -1, INNER, CENTER);
			},
			spots: [{ name: 'Middle', at: [0, 0, TOP] }],
		},
		{
			day: 21,
			note: 'The same trick again, one ring further out and on the other side. Concrete, with plates around your five legs.',
			build(site) {
				site.upgrade(CONCRETE);
				cut(site, INNER + 1, MIDDLE - 1);
				halfRing(site, MIDDLE, -1);
				spoke(site, -1, MIDDLE, INNER);
				cut(site, -INNER + 1, -CENTER - 1);
				closeWall(site, -1);
				spoke(site, 1, INNER, CENTER);
				for (const leg of LEGS(CENTER)) site.wrap(leg);
			},
			spots: [{ name: 'Middle', at: [0, 0, TOP] }],
		},
		{
			day: 28,
			note: 'The third half ring. More than 100 steps in the open, and each step has a drop of 14 blocks.',
			build(site) {
				cut(site, MIDDLE + 1, OUTER - 1);
				halfRing(site, OUTER, 1);
				spoke(site, -1, OUTER, MIDDLE);
				cut(site, -MIDDLE + 1, -INNER - 1);
				spoke(site, 1, MIDDLE, INNER);
				cut(site, CENTER + 1, INNER - 1);
				closeWall(site, 1);
				spoke(site, -1, INNER, CENTER);
			},
			spots: [{ name: 'Middle', at: [0, 0, TOP] }],
		},
		{
			day: 35,
			note: 'Steel under your feet, a roof with four turrets, plates around every tall pillar, and one missing block in each ring. Hit them while they jump.',
			build(site) {
				site.upgrade(STEEL, ([x, y]) => Math.max(Math.abs(x), Math.abs(y)) <= CENTER + 1);
				for (const x of [-CENTER, CENTER]) for (const y of [-CENTER, CENTER]) site.fill([x, y, TOP], [x, y, TOP + 2], site.block(POLE));
				site.fill([-CENTER, -CENTER, TOP + 3], [CENTER, CENTER, TOP + 3]);
				site.clear([1, 1, TOP + 3]);
				site.fit('ladder', [1, 1, TOP], [1, 1, TOP + 3]);
				for (const x of [-CENTER, CENTER]) for (const y of [-CENTER, CENTER]) site.fit('turret', [x, y, TOP + 4], [x, y, TOP + 4], y > 0 ? 2 : 0);
				for (const x of [INNER, -MIDDLE, OUTER]) site.clear([x, 0, 0], [x, 0, TOP - 1]);
				site.fit('generator', [1, -1, TOP]);
				site.material = CONCRETE;
				site.wrapAll();
			},
			spots: [{ name: 'Middle', at: [0, 0, TOP] }, { name: 'Roof', at: [0, 0, TOP + 4] }],
		},
	],
};
