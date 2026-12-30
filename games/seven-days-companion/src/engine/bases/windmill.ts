// A mill with a walk around it. The sails turn away what they spit at you.
import { BARS, CONCRETE, COBBLESTONE, disc, FRONT, outward, PYRAMID, rim, SLIT, stack, WOOD } from '../sample-kit.ts';
import type { Sample } from '../sample-kit.ts';
import type { Site } from '../site.ts';

const RADIUS = 3;
const WALK = RADIUS + 1;
/** The layer of the feet on the walk around the mill. */
const STAGE = 6;
const ATTIC = STAGE + 4;
const HUB = ATTIC + 3;
const SAIL = 5;
/** The sails hang in front of the mill, over the walk. */
const SAIL_ROW = RADIUS + 1;

/** Four arms like a pinwheel. Each one has a beam, and bars on one side of it. */
function sails(site: Site) {
	site.material = COBBLESTONE;
	site.fill([0, RADIUS - 1, HUB], [0, SAIL_ROW, HUB]);
	for (let out = 1; out <= SAIL; out++) {
		site.material = COBBLESTONE;
		for (const [x, z] of [[0, out], [out, 0], [0, -out], [-out, 0]]) site.put([x, SAIL_ROW, HUB + z]);
		site.material = WOOD;
		for (const [x, z] of [[1, out], [out, -1], [-1, -out], [-out, 1]]) site.put([x, SAIL_ROW, HUB + z], site.block(BARS, FRONT));
	}
}

export const windmill: Sample = {
	id: 'windmill',
	name: 'The Windmill',
	group: 'Mid',
	about: 'A walk goes around the mill, and the door is at the back. They pass your windows on the way. The sails hide you from the ones that spit.',
	riff: 'Close one half of the walk, so they must take the long way around. Or put a second walk higher up.',
	size: 31,
	days: [
		{
			day: 14,
			note: 'A round cobblestone mill with one room 6 blocks up, a walk around it and a ramp.',
			build(site) {
				site.material = COBBLESTONE;
				stack(site, rim(RADIUS), 0, STAGE + 2);
				for (const z of [STAGE - 1, ATTIC - 1]) stack(site, disc(RADIUS), z);
				site.walls([-WALK, -WALK, STAGE - 1], [WALK, WALK, STAGE - 1]);
				stack(site, rim(RADIUS).filter(([x, y]) => !(x && y)), STAGE + 1, STAGE + 1, (place) => site.block(BARS, outward(place)));
				stack(site, rim(RADIUS).filter(([x, y]) => Math.abs(x) === 1 || Math.abs(y) === 1), STAGE + 1, STAGE + 1, (place) => site.block(BARS, outward(place)));
				site.path([[WALK, 14, 0], [WALK, WALK, STAGE], [WALK, -WALK, STAGE], [0, -WALK, STAGE], [0, 1 - RADIUS, STAGE]]);
				site.fit('storage', [-2, 0, STAGE]);
				site.fit('spikes', [2, 6, 0], [3, 12, 0]);
			},
			spots: [{ name: 'Mill room', at: [0, 1, STAGE] }],
		},
		{
			day: 21,
			note: 'Concrete, a small room on top with a ledge over the walk, and the sails.',
			build(site) {
				site.upgrade(CONCRETE);
				stack(site, rim(2), ATTIC, HUB);
				stack(site, rim(2).filter(([x, y]) => !(x && y)), ATTIC + 1, ATTIC + 1, (place) => site.block(SLIT, outward(place)));
				site.material = WOOD;
				stack(site, disc(2), HUB + 1);
				stack(site, disc(1), HUB + 2);
				site.put([0, 0, HUB + 3], site.block(PYRAMID));
				sails(site);
				site.clear([-1, 1, STAGE], [-1, 1, ATTIC - 1]);
				site.fit('ladder', [-1, 1, STAGE], [-1, 1, ATTIC - 1], FRONT);
				site.clear([2, 0, ATTIC], [2, 0, ATTIC + 1]);
			},
			spots: [{ name: 'Mill room', at: [0, 1, STAGE] }, { name: 'Ledge', at: [RADIUS, 0, ATTIC] }],
		},
	],
};
