// A round tower with a path that winds up around it. You stand at the lamp, and see it from above.
import { CONCRETE, COBBLESTONE, cornersOf, disc, outward, PYRAMID, rim, SLIT, square, stack, STEEL } from '../sample-kit.ts';
import type { Sample } from '../sample-kit.ts';
import { POLE } from '../../config/blocks.ts';

const RADIUS = 3;
const PATH = RADIUS + 1;
/** The room where the path comes in. */
const ROOM = 12;
/** The layer of the feet next to the lamp. */
const LAMP = 17;
const STRIPE = 3;
const isStripe = (z: number) => Math.floor(z / STRIPE) % 2 === 1;

export const lighthouse: Sample = {
	id: 'lighthouse',
	name: 'The Lighthouse',
	group: 'Mid',
	about: 'The path winds up around the tower. You stand at the lamp, 17 blocks up, and shoot down at every turn of it. At the end they still need a ladder.',
	riff: 'Make the tower wider for a longer path. Or give the stripes other materials, and see what holds.',
	size: 41,
	days: [
		{
			day: 21,
			note: 'A tower with stripes of cobblestone and concrete, a path all the way around, and an open lamp room on top.',
			build(site) {
				for (let z = 0; z < LAMP; z++) {
					site.material = isStripe(z) ? COBBLESTONE : CONCRETE;
					stack(site, rim(RADIUS), z);
				}
				site.material = CONCRETE;
				stack(site, disc(RADIUS), ROOM - 1);
				stack(site, disc(RADIUS), LAMP - 1);
				// Four thin posts hold the roof, so nothing is in your view.
				stack(site, cornersOf(square(2)), LAMP, LAMP + 2, () => site.block(POLE));
				stack(site, disc(3), LAMP + 3);
				stack(site, disc(2), LAMP + 4);
				stack(site, disc(1), LAMP + 5);
				site.put([0, 0, LAMP + 6], site.block(PYRAMID));
				for (const place of [[RADIUS, 0], [-RADIUS, 0], [0, -RADIUS]] as const) site.put([...place, ROOM + 1], site.block(SLIT, outward(place)));

				site.path([[PATH, 17, 0], [PATH, PATH, 3], [PATH, -PATH, 6], [-PATH, -PATH, 9], [-PATH, PATH, 11], [0, PATH, ROOM], [0, RADIUS - 1, ROOM]]);
				site.clear([0, -1, ROOM], [0, -1, LAMP - 1]);
				site.fit('ladder', [0, -1, ROOM], [0, -1, LAMP - 1]);
				site.fit('light', [0, 0, LAMP], [0, 0, LAMP]);
				site.fit('storage', [-2, 0, ROOM]);
				site.fit('bed', [2, 0, ROOM]);
			},
			spots: [{ name: 'At the lamp', at: [1, RADIUS, LAMP] }, { name: 'Room at the door', at: [0, 0, ROOM] }],
		},
		{
			day: 28,
			note: 'The cobblestone stripes become steel. A blade trap waits at the door, and spikes catch the ones that fall.',
			build(site) {
				site.upgrade(STEEL, ([x, y, z]) => z < LAMP - 1 && isStripe(z) && Math.max(Math.abs(x), Math.abs(y)) <= RADIUS);
				site.material = CONCRETE;
				site.put([1, PATH + 1, ROOM - 1]);
				site.put([0, PATH + 1, ROOM - 1]);
				site.fit('blade-trap', [0, PATH + 1, ROOM]);
				site.fit('spikes', [-7, -7, 0], [-5, 7, 0]);
				site.fit('spikes', [-4, -7, 0], [7, -5, 0]);
				site.fit('generator', [2, 1, ROOM]);
			},
			spots: [{ name: 'At the lamp', at: [1, RADIUS, LAMP] }, { name: 'Room at the door', at: [0, 0, ROOM] }],
		},
	],
};
