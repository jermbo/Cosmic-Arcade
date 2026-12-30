// A ship on stilts. The stern is to the left and the bow to the right, and the horde comes from the side.
import { COBBLESTONE, CONCRETE, lowWall, STEEL, WOOD } from '../sample-kit.ts';
import type { Sample } from '../sample-kit.ts';
import { HALF, POLE } from '../../config/blocks.ts';
import type { Site } from '../site.ts';

/** The layer of the feet on the deck. */
const DECK = 14;
const [STERN, BOW] = [-12, 12];
/** The first deck, which later is under the cabin. */
const RAFT_END = -4;
const CABIN_END = -6;
const CABIN_ROOF = DECK + 4;
const PLANK_ROW = 9;
const LEG_COLUMNS = [-10, -5, 2, 7];
const MAIN_MAST = 3;
const BACK_MAST = -9;
/** The floor of the crow's nest. */
const NEST = DECK + 14;

/** Half the width of the ship. It gets narrow at the bow. */
function widthAt(x: number): number {
	if (x > 11) return 0;
	if (x > 9) return 1;
	return x > 7 ? 2 : 3;
}

function legs(site: Site, columns: number[]) {
	for (const x of columns) for (const y of [-2, 2]) site.fill([x, y, 0], [x, y, DECK - 2]);
}

function deck(site: Site, from: number, to: number) {
	for (let x = from; x <= to; x++) site.fill([x, -widthAt(x), DECK - 1], [x, widthAt(x), DECK - 1]);
}

/** The low wall along the side of the deck. */
function railing(site: Site, from: number, to: number) {
	for (let x = from; x <= to; x++) {
		const [here, next] = [widthAt(x), x === to ? 0 : widthAt(x + 1)];
		for (let y = -here; y <= here; y++) if (Math.abs(y) === here || Math.abs(y) > next || x === STERN) site.put([x, y, DECK], site.block(HALF));
	}
}

/** Two rows of planks under the deck, and a narrow bottom. */
function hull(site: Site) {
	for (let x = STERN; x <= BOW - 1; x++) {
		const wide = widthAt(x);
		for (const z of [DECK - 3, DECK - 2]) for (let y = -wide; y <= wide; y++) if (Math.abs(y) === wide || x === STERN || x === BOW - 1) site.put([x, y, z]);
		if (x > STERN && x < BOW - 2) site.fill([x, 1 - wide, DECK - 4], [x, wide - 1, DECK - 4]);
	}
}

interface Sail {
	half: number;
	from: number;
	to: number;
}

/** A mast with sails across the ship. Below the deck it is a leg of concrete. */
function mast(site: Site, x: number, top: number, sails: Sail[]) {
	site.material = CONCRETE;
	site.fill([x, 0, 0], [x, 0, DECK - 1]);
	site.material = WOOD;
	site.fill([x, 0, DECK], [x, 0, top]);
	for (const { half, from, to } of sails) site.fill([x, -half, from], [x, half, to]);
}

export const ark: Sample = {
	id: 'ark',
	name: 'The Ark',
	group: 'Journey',
	about: 'A ship on stilts, 14 blocks up. It starts as a raft, and each horde adds a real part of a ship that also does a job in the fight.',
	riff: 'Turn it around, so they come in at the back. Or add a second ship.',
	size: 51,
	days: [
		{
			day: 7,
			note: 'A wood raft on four legs and one gangplank. It is the back of the ship, so nothing gets thrown away later.',
			build(site) {
				site.material = WOOD;
				legs(site, LEG_COLUMNS.slice(0, 2));
				deck(site, STERN, RAFT_END);
				railing(site, STERN, RAFT_END);
				site.walls([RAFT_END, -3, DECK], [RAFT_END, 3, DECK], site.block(HALF));
				site.path([[-24, PLANK_ROW, 0], [RAFT_END, PLANK_ROW, DECK], [RAFT_END, 2, DECK]]);
				site.fit('storage', [-11, -2, DECK]);
			},
			spots: [{ name: 'Raft', at: [-8, 0, DECK] }],
		},
		{
			day: 14,
			note: 'The whole deck. The gangplank now goes along the ship to the bow, so they come at you over the full length of it.',
			build(site) {
				site.upgrade(COBBLESTONE, ([, , z]) => z < DECK - 1);
				legs(site, LEG_COLUMNS);
				site.clear([RAFT_END, 4, 0], [RAFT_END, PLANK_ROW - 1, DECK - 1]);
				site.clear([RAFT_END, -3, DECK], [RAFT_END, 3, DECK]);
				site.material = WOOD;
				deck(site, RAFT_END, BOW);
				railing(site, RAFT_END, BOW);
				site.path([[RAFT_END, PLANK_ROW, DECK], [8, PLANK_ROW, DECK], [8, 1, DECK]]);
			},
			spots: [{ name: 'Back of the ship', at: [-9, 0, DECK] }],
		},
		{
			day: 21,
			note: 'A concrete hull, and a cabin with stairs to its roof. Shoot through the cabin bars, or stand on top.',
			build(site) {
				site.upgrade(CONCRETE);
				hull(site);
				site.walls([STERN, -3, DECK], [CABIN_END, 3, DECK + 2]);
				site.fill([STERN, -3, DECK + 3], [CABIN_END, 3, DECK + 3]);
				site.walls([STERN, -3, CABIN_ROOF], [CABIN_END, 3, CABIN_ROOF], site.block(HALF));
				site.fill([CABIN_END, -2, DECK + 1], [CABIN_END, 1, DECK + 1], site.block(POLE));
				site.path([[0, 2, DECK], [CABIN_END + 1, 2, CABIN_ROOF], [CABIN_END, 2, CABIN_ROOF]]);
				site.clear([-11, -2, DECK], [-11, -2, DECK + 3]);
				site.fit('ladder', [-11, -2, DECK], [-11, -2, DECK + 3]);
				site.fit('storage', [-11, 2, DECK]);
				site.fit('bed', [-11, 0, DECK]);
			},
			spots: [{ name: 'Cabin roof', at: [-8, -1, CABIN_ROOF] }, { name: 'Cabin window', at: [-7, 0, DECK] }],
		},
		{
			day: 28,
			note: 'Two masts with sails, a crow\'s nest to shoot from, and stacks of cargo that make them zigzag over the deck.',
			build(site) {
				site.material = WOOD;
				mast(site, MAIN_MAST, NEST, [{ half: 6, from: DECK + 4, to: DECK + 8 }, { half: 4, from: DECK + 10, to: DECK + 12 }]);
				mast(site, BACK_MAST, DECK + 12, [{ half: 4, from: DECK + 7, to: DECK + 10 }]);
				site.fill([MAIN_MAST - 1, -1, NEST], [MAIN_MAST + 1, 1, NEST]);
				site.clear([MAIN_MAST - 1, 0, NEST]);
				site.fit('ladder', [MAIN_MAST - 1, 0, DECK], [MAIN_MAST - 1, 0, NEST], 1);
				site.material = CONCRETE;
				site.fill([6, -1, DECK], [6, 3, DECK + 1]);
				site.fill([4, -3, DECK], [4, 1, DECK + 1]);
			},
			spots: [{ name: 'Cabin roof', at: [-7, -1, CABIN_ROOF] }, { name: 'Crow\'s nest', at: [MAIN_MAST, 1, NEST + 1] }],
		},
		{
			day: 35,
			note: 'A steel hull with dart traps as cannons, turrets on the cabin, blade traps in the cargo and steel plates around every leg.',
			build(site) {
				site.upgrade(STEEL, ([x, y, z]) => z < DECK && Math.abs(y) <= widthAt(x));
				site.material = STEEL;
				for (const x of [-8, -2, 4]) site.fit('dart-trap', [x, 4, DECK - 2], [x, 4, DECK - 2], 2);
				for (const y of [-3, 3]) for (const x of [STERN, CABIN_END]) site.put([x, y, CABIN_ROOF]);
				for (const y of [-3, 3]) site.fit('turret', [STERN, y, CABIN_ROOF + 1], [STERN, y, CABIN_ROOF + 1], 1);
				site.fit('turret', [CABIN_END, -3, CABIN_ROOF + 1], [CABIN_END, -3, CABIN_ROOF + 1], 1);
				// At the open end of each stack.
				for (const [x, y] of [[6, -1], [4, 1]]) {
					site.clear([x, y, DECK + 1]);
					site.fit('blade-trap', [x, y, DECK + 1]);
				}
				site.fill([BOW + 1, 0, DECK], [BOW + 3, 0, DECK], site.block(POLE, 1));
				site.fit('generator', [-11, 1, DECK]);
				site.wrapAll();
			},
			spots: [{ name: 'Cabin roof', at: [-7, -1, CABIN_ROOF] }, { name: 'Crow\'s nest', at: [MAIN_MAST, 1, NEST + 1] }],
		},
	],
};
