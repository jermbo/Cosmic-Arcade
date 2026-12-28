// A trench over the whole plot, and one covered bridge with a hole in its floor.
import { CONCRETE, COBBLESTONE, gableRoof, LEFT, RAILING, RIGHT, SLIT, WOOD } from '../sample-kit.ts';
import type { Sample } from '../sample-kit.ts';
import { POLE } from '../../config/blocks.ts';

const TRENCH = { back: 1, front: 6, depth: 5 };
const EDGE = 10;
const CABIN = { x0: -4, y0: -7, x1: 4, y1: -1 };
const HOLE = 3;

export const coveredBridge: Sample = {
	id: 'covered-bridge',
	name: 'Covered bridge',
	group: 'Early',
	about: 'A deep trench, and one bridge over it. The bridge has a roof and railings, so nobody walks beside you. In the middle, one floor block is missing.',
	riff: 'Make the bridge longer and leave out a second block. Or dig the trench deeper, down to 7.',
	size: 21,
	days: [
		{
			day: 14,
			note: 'Dig 5 deep, and build the bridge and a cabin behind it. Zombies in the trench find the stairs on the left and have to start again.',
			build(site) {
				site.clear([-EDGE, TRENCH.back, -TRENCH.depth], [EDGE, TRENCH.front, -1]);
				site.material = COBBLESTONE;
				site.walls([CABIN.x0, CABIN.y0, 0], [CABIN.x1, CABIN.y1, 2]);
				for (const x of [-3, -2, 2, 3]) site.put([x, CABIN.y1, 1], site.block(SLIT));
				site.fill([-1, TRENCH.back, -1], [1, TRENCH.front, -1]);
				site.path([[-9, TRENCH.back, -TRENCH.depth], [-9, TRENCH.front + 1, 0]]);

				site.material = WOOD;
				gableRoof(site, { x0: CABIN.x0 - 1, y0: CABIN.y0 - 1, x1: CABIN.x1 + 1, y1: 0 }, 3, [CABIN.y0, CABIN.y1]);
				for (const [x, side] of [[-1, LEFT], [1, RIGHT]]) {
					site.fill([x, TRENCH.back, 0], [x, TRENCH.front, 0], site.block(RAILING, side));
					for (const y of [TRENCH.back, TRENCH.front]) site.fill([x, y, 0], [x, y, 1], site.block(POLE));
				}
				gableRoof(site, { x0: -2, y0: TRENCH.back, x1: 2, y1: TRENCH.front }, 2, []);
				site.path([[0, TRENCH.front + 2, 0], [0, CABIN.y1 - 1, 0]]);
				site.clear([0, HOLE, -1]);

				site.fit('spikes', [-2, TRENCH.back + 1, -TRENCH.depth], [2, TRENCH.front, -TRENCH.depth]);
				site.fit('storage', [-3, -6, 0]);
				site.fit('bed', [3, -6, 0]);
			},
			spots: [{ name: 'End of the bridge', at: [0, -3, 0] }],
		},
		{
			day: 21,
			note: 'Concrete for the cabin and the bridge floor. Two dart traps shoot along the trench, at the ones that fell.',
			build(site) {
				site.upgrade(CONCRETE, ([, y, z]) => z < 3 && (y < TRENCH.back || z < 0));
				site.fit('dart-trap', [-7, TRENCH.back, -TRENCH.depth], [-7, TRENCH.back, -TRENCH.depth], RIGHT);
				site.fit('dart-trap', [8, TRENCH.front, -TRENCH.depth], [8, TRENCH.front, -TRENCH.depth], LEFT);
				site.fit('generator', [2, -6, 0]);
			},
			spots: [{ name: 'End of the bridge', at: [0, -3, 0] }],
		},
	],
};
