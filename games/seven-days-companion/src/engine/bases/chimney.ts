// They climb around a chimney, and the only way on is down through it. The fall is a part of the route.
import { BARS, BACK, CONCRETE, railing, RIGHT, square, STEEL } from '../sample-kit.ts';
import type { Sample } from '../sample-kit.ts';

const SHAFT = 2;
/** The path runs against the chimney, so the chimney holds it. */
const PATH = SHAFT + 1;
const TOP = 14;
const ROOM = { x0: -3, y0: -8, x1: 3, y1: -SHAFT };
/** You can jump to the ladder, and they cannot. */
const LADDER_START = 2;

export const chimney: Sample = {
	id: 'chimney',
	name: 'The Chimney',
	group: 'Mid',
	about: 'The path goes up around the chimney, and the only way on is down through it. Every single one falls 14 blocks before it sees you.',
	riff: 'Make the chimney higher, and compare what gets to the bottom. Or put blade traps in the shaft.',
	size: 31,
	days: [
		{
			day: 21,
			note: 'A concrete chimney with a path around it, spikes at the bottom, and your room behind it. A ladder inside is your way out.',
			build(site) {
				site.material = CONCRETE;
				site.walls([-SHAFT, -SHAFT, 0], [SHAFT, SHAFT, TOP - 1]);
				railing(site, square(SHAFT), TOP);
				site.walls([ROOM.x0, ROOM.y0, 0], [ROOM.x1, ROOM.y1, 2]);
				site.fill([ROOM.x0, ROOM.y0, 3], [ROOM.x1, ROOM.y1 - 1, 3]);
				for (const x of [-1, 1]) site.fill([x, -SHAFT, 0], [x, -SHAFT, 2], site.block(BARS, BACK));
				site.clear([0, -SHAFT, 0], [0, -SHAFT, 1]);
				site.clear([-1, -1, 0], [1, 1, TOP]);
				site.path([[PATH, 14, 0], [PATH, PATH, 3], [PATH, -PATH, 6], [-PATH, -PATH, 9], [-PATH, PATH, 12], [0, PATH, TOP], [0, SHAFT, TOP]]);
				site.fit('ladder', [1, -1, LADDER_START], [1, -1, TOP - 1], RIGHT);
				site.fit('spikes', [-1, -1, 0], [1, 1, 0]);
				site.fit('storage', [2, -7, 0]);
				site.fit('bed', [-2, -7, 0]);
			},
			spots: [{ name: 'Behind the chimney', at: [0, -5, 0] }],
		},
		{
			day: 28,
			note: 'After a long fall they hit what is near them. So the bottom of the chimney is steel now, and two blocks thick.',
			build(site) {
				site.upgrade(STEEL, ([x, y, z]) => z < 4 && Math.max(Math.abs(x), Math.abs(y)) <= SHAFT);
				site.fill([-PATH, 1 - PATH, 0], [-PATH, PATH, 2]);
				site.fill([PATH, 1 - PATH, 0], [PATH, PATH - 1, 1]);
				site.fill([-PATH, PATH, 0], [PATH - 1, PATH, 2]);
				site.fit('dart-trap', [-2, -3, 0], [-2, -3, 0], BACK);
				site.fit('generator', [2, -3, 0]);
			},
			spots: [{ name: 'Behind the chimney', at: [0, -5, 0] }],
		},
	],
};
