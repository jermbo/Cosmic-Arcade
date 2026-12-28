// Two stands and one bridge. When the first one gets too full, you walk over and fight again.
import { CONCRETE, COBBLESTONE, cornersOf, FRONT, grow, hipRoof, railing, square, stack, STEEL, WOOD } from '../sample-kit.ts';
import type { Area, Place, Sample } from '../sample-kit.ts';
import { POLE } from '../../config/blocks.ts';
import type { Site } from '../site.ts';

const FIRST = square(3, [0, 2]);
const SECOND = square(3, [0, -11]);
const FIRST_TOP = 12;
const SECOND_TOP = 14;
/** The missing block in the bridge. */
const GAP = -6;

/** One leg on each corner, and one in the middle. */
const legsOf = (area: Area): Place[] => [...cornersOf(area), [(area.x0 + area.x1) / 2, (area.y0 + area.y1) / 2]];

function stand(site: Site, area: Area, top: number, material: number) {
	site.material = material;
	stack(site, legsOf(area), 0, top - 2);
	site.fill([area.x0, area.y0, top - 1], [area.x1, area.y1, top - 1]);
	railing(site, area, top);
	stack(site, cornersOf(area), top, top + 2, () => site.block(POLE));
	site.material = WOOD;
	hipRoof(site, grow(area, 1), top + 3);
	site.material = material;
}

export const planB: Sample = {
	id: 'plan-b',
	name: 'Plan B',
	group: 'Mid',
	about: 'Every stand gets too full at some point. Here you walk back over a thin bridge, jump the gap, and start again on a second stand that is still whole.',
	riff: 'Add a plan C behind it. Or put the second stand lower, so they fall when they follow you.',
	size: 51,
	days: [
		{
			day: 21,
			note: 'The first stand has the ramp. The second one is 2 blocks higher, and the bridge between them misses one block.',
			build(site) {
				stand(site, FIRST, FIRST_TOP, COBBLESTONE);
				stand(site, SECOND, SECOND_TOP, CONCRETE);
				site.path([[0, 21, 0], [0, FIRST.y1 + 1, FIRST_TOP], [0, FIRST.y1, FIRST_TOP]]);
				site.path([[0, FIRST.y0, FIRST_TOP], [0, SECOND.y1, SECOND_TOP]]);
				site.clear([0, GAP, SECOND_TOP - 1]);
				site.fit('storage', [2, -13, SECOND_TOP]);
				site.fit('bed', [-2, -13, SECOND_TOP]);
			},
			spots: [{ name: 'First stand', at: [0, 2, FIRST_TOP] }, { name: 'Second stand', at: [0, -10, SECOND_TOP] }],
		},
		{
			day: 28,
			note: 'Now the first stand is a trap. When you leave it, two blade traps and the turrets of the second stand take over.',
			build(site) {
				site.upgrade(CONCRETE, ([, , z]) => z < FIRST_TOP);
				for (const place of [...legsOf(FIRST), ...legsOf(SECOND)]) site.wrap([...place, 0]);
				for (const x of [-1, 1]) site.fit('blade-trap', [x, 0, FIRST_TOP]);
				site.material = STEEL;
				for (const x of [-2, 2]) {
					site.put([x, SECOND.y1, SECOND_TOP]);
					site.fit('turret', [x, SECOND.y1, SECOND_TOP + 1], [x, SECOND.y1, SECOND_TOP + 1], FRONT);
				}
				site.fit('spikes', [-2, -7, 0], [2, -3, 0]);
				site.fit('generator', [0, -13, SECOND_TOP]);
			},
			spots: [{ name: 'First stand', at: [0, 2, FIRST_TOP] }, { name: 'Second stand', at: [0, -10, SECOND_TOP] }],
		},
	],
};
