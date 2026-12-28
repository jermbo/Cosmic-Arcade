// The smallest base that works: a round room, half in the ground, with slits all around.
import { COBBLESTONE, disc, outward, rim, SLAB, SLIT, stack } from '../sample-kit.ts';
import type { Sample } from '../sample-kit.ts';

const RADIUS = 3;

export const pillbox: Sample = {
	id: 'pillbox',
	name: 'The Pillbox',
	group: 'Early',
	about: 'For the night when you have no time and no blocks. You stand one block deep, look out at the height of their legs, and they walk around you to find the stairs.',
	riff: 'Move the stairs to one side for a longer walk. Or use it as the last room under a bigger base.',
	size: 21,
	days: [
		{
			day: 7,
			note: 'Dig one block deep, put a ring of arrow slits on the edge and a roof on top. The stairs are at the back.',
			build(site) {
				site.material = COBBLESTONE;
				stack(site, rim(RADIUS), 0, 0, (place) => site.block(SLIT, outward(place)));
				stack(site, disc(RADIUS), 1);
				stack(site, disc(RADIUS - 1), 2, 2, () => site.block(SLAB));
				for (const [x, y] of disc(RADIUS - 1)) site.clear([x, y, -1], [x, y, 0]);
				site.path([[0, -8, 0], [0, -RADIUS - 1, -1], [0, 1 - RADIUS, -1]]);
				site.fit('spikes', [-5, 5, 0], [5, 6, 0]);
				site.fit('spikes', [-6, -3, 0], [-5, 3, 0]);
				site.fit('storage', [2, 0, -1]);
			},
			spots: [{ name: 'Middle', at: [0, 1, -1] }],
		},
	],
};
