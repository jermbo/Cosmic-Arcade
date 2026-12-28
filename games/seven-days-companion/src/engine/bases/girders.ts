// A wall of slopes in front of your window. They climb it from side to side, and you see every step.
import { CONCRETE, COBBLESTONE, cornersOf, FRONT, LEFT, railing, RIGHT, slowClimb, square, stack, STEEL } from '../sample-kit.ts';
import type { Sample } from '../sample-kit.ts';
import { POLE } from '../../config/blocks.ts';

/** How far the slopes go to each side. */
const END = 8;
/** Two rows of slopes, so each one has room above it. */
const [NEAR, FAR] = [6, 8];
const RISE = 4;
const TOP = RISE * 3;
const ROOM = 6;
const TOWER = square(3, [0, -2]);

export const girders: Sample = {
	id: 'girders',
	name: 'Girders',
	group: 'Mid',
	about: 'Like the first level of an old arcade game, and you are at the top. Three slopes run from side to side, right in front of your window. All of it is in sight, and all of it is open to fall from.',
	riff: 'Add a fourth slope. Or leave out one block on each slope, so they have to jump.',
	size: 41,
	days: [
		{
			day: 21,
			note: 'Three cobblestone slopes, and a concrete tower with a room in the middle and a deck on top.',
			build(site) {
				const { x0, y0, x1, y1 } = TOWER;
				site.material = CONCRETE;
				stack(site, cornersOf(TOWER), 0, TOP - 1);
				for (const z of [ROOM - 1, ROOM + 3, TOP - 1]) site.fill([x0, y0, z], [x1, y1, z]);
				site.walls([x0, y0, ROOM], [x1, y1, ROOM + 2]);
				for (const z of [ROOM + 1, ROOM + 2]) site.fill([x0 + 1, y1, z], [x1 - 1, y1, z], site.block(POLE));
				railing(site, TOWER, TOP);
				site.clear([-2, -4, ROOM], [-2, -4, TOP - 1]);
				site.fit('ladder', [-2, -4, ROOM], [-2, -4, TOP - 1]);

				site.material = COBBLESTONE;
				// Thin posts between the two rows. You see past them.
				for (const x of [-6, -2, 2, 6]) site.fill([x, 7, 0], [x, 7, TOP - 1], site.block(POLE));
				site.path([
					[END, 18, 0],
					[END, FAR, 0],
					...slowClimb([END, FAR, 0], [-END, FAR, RISE]),
					[-END, NEAR, RISE],
					...slowClimb([-END, NEAR, RISE], [END, NEAR, RISE * 2]),
					[END, FAR, RISE * 2],
					...slowClimb([END, FAR, RISE * 2], [-END, FAR, TOP]),
					[-END, NEAR, TOP],
					[0, NEAR, TOP],
					[0, y1, TOP],
				]);
				site.fit('storage', [2, -4, ROOM]);
				site.fit('bed', [2, -3, ROOM]);
			},
			spots: [{ name: 'Top deck', at: [1, 0, TOP] }, { name: 'Window', at: [0, 0, ROOM] }],
		},
		{
			day: 28,
			note: 'Blade traps where they turn, turrets on the deck, steel legs under the tower and spikes below it all.',
			build(site) {
				site.upgrade(STEEL, ([x, y, z]) => z < ROOM && Math.abs(x) <= TOWER.x1 && y <= TOWER.y1);
				site.material = CONCRETE;
				for (const [x, z] of [[-END - 1, RISE], [END + 1, RISE * 2], [-END - 1, TOP]]) {
					site.put([x, 7, z - 1]);
					site.fit('blade-trap', [x, 7, z]);
				}
				for (const [x, turn] of [[TOWER.x0, LEFT], [TOWER.x1, RIGHT]]) {
					site.put([x, TOWER.y1, TOP]);
					site.fit('turret', [x, TOWER.y1, TOP + 1], [x, TOWER.y1, TOP + 1], turn && FRONT);
				}
				site.fit('spikes', [-6, 5, 0], [6, 9, 0]);
				site.fit('generator', [-1, -4, ROOM]);
			},
			spots: [{ name: 'Top deck', at: [1, 0, TOP] }, { name: 'Window', at: [0, 0, ROOM] }],
		},
	],
};
