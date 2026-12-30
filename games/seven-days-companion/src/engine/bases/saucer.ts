// A round disc on one thick leg. Steel carries far, so there is nothing under the edge to break.
import { BARS, CONCRETE, disc, FRONT, BACK, outward, PYRAMID, rim, stack, STEEL } from '../sample-kit.ts';
import type { Sample } from '../sample-kit.ts';
import { RAMP } from '../../config/blocks.ts';

const RADIUS = 9;
/** The layer of the feet on the disc. */
const DECK = 13;
const DOME = 4;
const LEG = 2;

export const saucer: Sample = {
	id: 'saucer',
	name: 'The Saucer',
	group: 'Late',
	about: 'One long ramp, and then a walk around the dome to a door at the back. There is no railing, so every hit can send them 13 blocks down. One steel leg holds it all.',
	riff: 'Give the disc a hole in the floor. Or try it in concrete, and see where it starts to break.',
	size: 51,
	days: [
		{
			day: 49,
			note: 'A steel leg with plates of concrete, the disc, and a dome with bars all around.',
			build(site) {
				site.material = STEEL;
				stack(site, disc(LEG), 0, DECK - 1);
				stack(site, disc(4), DECK - 3);
				stack(site, disc(6), DECK - 2);
				stack(site, disc(RADIUS), DECK - 1);
				site.material = CONCRETE;
				stack(site, rim(LEG + 1), 0, 3);

				stack(site, rim(DOME), DECK);
				stack(site, rim(DOME), DECK + 1, DECK + 1, (place) => site.block(BARS, outward(place)));
				stack(site, rim(DOME), DECK + 2);
				stack(site, rim(DOME), DECK + 3, DECK + 3, (place) => site.block(RAMP, (outward(place) + 2) % 4));
				stack(site, disc(DOME - 1), DECK + 3);
				stack(site, disc(DOME - 2), DECK + 4);
				site.put([0, 0, DECK + 5], site.block(PYRAMID));
				site.clear([0, -DOME, DECK], [0, -DOME, DECK + 1]);

				site.path([[0, 25, 0], [0, RADIUS + 1, DECK], [0, RADIUS, DECK]]);
				rim(RADIUS - 1).filter((_, at) => at % 3 === 0).forEach(([x, y]) => site.fit('light', [x, y, DECK - 2]));
				for (const x of [-2, 2]) site.fit('turret', [x, 0, DECK + 5], [x, 0, DECK + 5], x > 0 ? FRONT : BACK);
				site.fit('blade-trap', [-2, -6, DECK]);
				site.fit('blade-trap', [2, -6, DECK]);
				site.fit('storage', [-2, 0, DECK]);
				site.fit('generator', [-2, 1, DECK]);
				site.fit('battery', [-2, -1, DECK]);
				site.fit('spikes', [-3, 10, 0], [-1, 20, 0]);
				site.fit('spikes', [1, 10, 0], [3, 20, 0]);
			},
			spots: [{ name: 'Dome', at: [1, 2, DECK] }],
		},
	],
};
