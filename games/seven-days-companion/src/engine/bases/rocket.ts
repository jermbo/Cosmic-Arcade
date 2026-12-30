// A rocket and its launch tower. They climb the launch tower and cross one thin bridge to your cockpit.
import { BARS, CONCRETE, cornersOf, disc, outward, PYRAMID, rim, square, stack, STEEL } from '../sample-kit.ts';
import type { Place, Sample } from '../sample-kit.ts';
import { POLE, RAMP } from '../../config/blocks.ts';
import type { Site } from '../site.ts';

const RADIUS = 3;
const COCKPIT = 16;
const CARGO = 10;
const NOSE = COCKPIT + 4;
/** The launch tower stands to the right of the rocket. */
const TOWER = { x: 11, half: 3 };
const FIN_HEIGHTS = [6, 4, 2];

/** A fin on each side. It gets lower to the outside, and also holds the rocket. */
function fins(site: Site) {
	for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as Place[]) {
		FIN_HEIGHTS.forEach((height, at) => {
			const place: Place = [dx * (RADIUS + 1 + at), dy * (RADIUS + 1 + at)];
			stack(site, [place], 0, height - 1);
			site.put([...place, height], site.block(RAMP, (outward(place) + 2) % 4));
		});
	}
}

function nose(site: Site) {
	stack(site, disc(3), NOSE - 1);
	stack(site, rim(3), NOSE, NOSE, (place) => site.block(RAMP, (outward(place) + 2) % 4));
	stack(site, disc(2), NOSE, NOSE + 1);
	stack(site, disc(1), NOSE + 2, NOSE + 3);
	site.put([0, 0, NOSE + 4], site.block(PYRAMID));
}

export const rocket: Sample = {
	id: 'rocket',
	name: 'The Rocket',
	group: 'Late',
	about: 'They climb the launch tower next to you, and the only way over is a bridge one block wide, 16 blocks up. You sit in the cockpit and look right down it.',
	riff: 'Leave out a block in the bridge. Or build a second rocket, and let the bridge go on to it.',
	size: 41,
	days: [
		{
			day: 35,
			note: 'A concrete rocket with a cockpit, and the launch tower with stairs all around it.',
			build(site) {
				site.material = CONCRETE;
				stack(site, rim(RADIUS), 0, NOSE - 2);
				for (const z of [CARGO - 1, COCKPIT - 1]) stack(site, disc(RADIUS), z);
				nose(site);
				fins(site);
				stack(site, rim(RADIUS), COCKPIT + 1, COCKPIT + 1, (place) => site.block(BARS, outward(place)));
				for (const z of [CARGO + 1, 5]) stack(site, [[0, RADIUS], [0, -RADIUS], [-RADIUS, 0]], z, z, (place) => site.block(BARS, outward(place)));
				const [left, right] = [TOWER.x - TOWER.half, TOWER.x + TOWER.half];
				// Four thin posts inside the stairs hold them on every side.
				stack(site, cornersOf(square(TOWER.half - 1, [TOWER.x, 0])), 0, COCKPIT - 2, () => site.block(POLE));
				site.path([[right, 17, 0], [right, 3, 0], [right, -3, 4], [left, -3, 8], [left, 3, 12], [right, 3, COCKPIT], [right, 0, COCKPIT], [RADIUS - 1, 0, COCKPIT]]);
				site.clear([-1, 1, CARGO], [-1, 1, COCKPIT - 1]);
				site.fit('ladder', [-1, 1, CARGO], [-1, 1, COCKPIT - 1]);
				site.fit('storage', [-2, 0, CARGO], [-2, 1, CARGO]);
				site.fit('bed', [0, -2, CARGO]);
			},
			spots: [{ name: 'Cockpit', at: [-1, 0, COCKPIT] }],
		},
		{
			day: 49,
			note: 'A steel hull and steel fins, a dart trap in the cockpit, and blade traps at both ends of the bridge.',
			build(site) {
				site.upgrade(STEEL, ([x, y, z]) => Math.max(Math.abs(x), Math.abs(y)) <= RADIUS + 3 && z < NOSE - 1 && z !== CARGO + 3 && z !== CARGO + 2);
				site.material = CONCRETE;
				for (const [x, z] of [[RADIUS + 1, COCKPIT], [TOWER.x + 1, COCKPIT]]) {
					site.put([x, -1, z - 1]);
					site.fit('blade-trap', [x, -1, z]);
				}
				site.fit('dart-trap', [0, -2, COCKPIT], [0, -2, COCKPIT], 1);
				site.fit('generator', [0, 2, CARGO]);
				site.fit('battery', [1, 2, CARGO]);
				site.fit('spikes', [7, -5, 0], [15, -4, 0]);
			},
			spots: [{ name: 'Cockpit', at: [-1, 0, COCKPIT] }],
		},
	],
};
