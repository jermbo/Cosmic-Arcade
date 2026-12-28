// Three storeys, each smaller than the one below it. The stairs change sides on every floor.
import { BARS, CONCRETE, grow, hipRoof, outward, slope, square, STEEL, WOOD } from '../sample-kit.ts';
import type { Place, Sample } from '../sample-kit.ts';
import { POLE } from '../../config/blocks.ts';
import type { Site } from '../site.ts';

const STOREY = 4;
/** Half the width of each storey. */
const HALVES = [5, 4, 3];
const TOP = STOREY * 2;

function storey(site: Site, half: number, z: number) {
	site.walls([-half, -half, z], [half, half, z + 2]);
	site.fill([-half, -half, z + 3], [half, half, z + 3]);
	const middles: Place[] = [[half, 0], [-half, 0], [0, half], [0, -half]];
	for (const place of middles) for (const aside of [-1, 0, 1]) {
		const [x, y] = place;
		site.put([x || aside, y || aside, z + 1], site.block(BARS, outward(place)));
	}
}

/** A wide roof around a storey, with corners that point up. */
function eaves(site: Site, half: number, z: number) {
	slope(site, square(half + 2), z);
	site.walls([-half - 1, -half - 1, z], [half + 1, half + 1, z]);
	slope(site, square(half + 1), z + 1);
	const tip = half + 2;
	for (const x of [-tip, tip]) for (const y of [-tip, tip]) {
		site.put([x, y, z]);
		site.put([x, y, z + 1], site.block(POLE));
	}
}

export const pagoda: Sample = {
	id: 'pagoda',
	name: 'The Pagoda',
	group: 'Late',
	about: 'The fight is inside. They cross every floor to find the next stairs, and you wait at the top of the last one. Wide roofs keep climbers off the walls.',
	riff: 'Add a storey at the bottom, two blocks wider. Or give each floor its own trap.',
	size: 41,
	days: [
		{
			day: 35,
			note: 'Three concrete storeys with wood roofs, and stairs that change sides on each floor.',
			build(site) {
				HALVES.forEach((half, at) => {
					site.material = CONCRETE;
					storey(site, half, at * STOREY);
					site.material = WOOD;
					if (at < HALVES.length - 1) eaves(site, half, at * STOREY + 2);
				});
				hipRoof(site, grow(square(HALVES[2]), 1), TOP + 3);
				site.fill([0, 0, TOP + 8], [0, 0, TOP + 9], site.block(POLE));
				site.material = CONCRETE;
				site.path([[0, 8, 0], [0, 3, 0], [3, 3, 0], [3, -3, STOREY], [-2, -3, STOREY], [-2, 2, TOP]]);
				// An open stairwell, so you see them on the floor below.
				site.clear([-1, -2, TOP - 1], [-1, 1, TOP - 1]);
				site.fit('storage', [2, 2, TOP]);
				site.fit('bed', [2, -2, TOP]);
			},
			spots: [{ name: 'Top of the stairs', at: [-1, 2, TOP] }],
		},
		{
			day: 42,
			note: 'Steel around the first floor, a trap on each floor, and lights so you see them come.',
			build(site) {
				site.upgrade(STEEL, ([x, y, z]) => z < 3 && Math.max(Math.abs(x), Math.abs(y)) === HALVES[0]);
				site.fit('electric-fence', [1, 3, 0]);
				site.fit('electric-fence', [2, -3, STOREY]);
				site.fit('blade-trap', [1, -2, STOREY]);
				site.fit('blade-trap', [1, 1, 0]);
				for (const z of [0, STOREY]) site.fit('light', [-3, 0, z]);
				site.fit('generator', [-4, -4, 0]);
				site.fit('battery', [-3, -4, 0]);
				site.fit('spikes', [-4, 9, 0], [4, 11, 0]);
			},
			spots: [{ name: 'Top of the stairs', at: [-1, 2, TOP] }],
		},
	],
};
