// A barn with open doors. You stand on the hay loft, and later on a silo next to it.
import { BARS, COBBLESTONE, disc, FRONT, gableRoof, hipRoof, RAILING, rim, roundRailing, square, stack, WINDOW, WOOD } from '../sample-kit.ts';
import type { Place, Sample } from '../sample-kit.ts';
import { POLE } from '../../config/blocks.ts';

const WALL = { x0: -3, y0: -7, x1: 3, y1: 3 };
/** The first layer of the roof. */
const EAVES = 6;
const LOFT = 4;
/** The front edge of the loft. */
const LOFT_EDGE = -3;
const SILO: Place = [5, -5];
const SILO_TOP = 11;

export const barn: Sample = {
	id: 'barn',
	name: 'The Barn',
	group: 'Early',
	about: 'The doors stand open, and that is the plan. They run in, turn to the stairs, and you hit them from the hay loft the whole time.',
	riff: 'Put bales of hay on the floor to make them zigzag. Or lead the stairs up the other side.',
	size: 31,
	days: [
		{
			day: 7,
			note: 'A wood barn with a loft at the back and one stair along the wall.',
			build(site) {
				site.material = WOOD;
				site.walls([WALL.x0, WALL.y0, 0], [WALL.x1, WALL.y1, EAVES - 1]);
				gableRoof(site, { ...WALL, x0: WALL.x0 - 1, x1: WALL.x1 + 1, y1: WALL.y1 + 1 }, EAVES, [WALL.y0, WALL.y1]);
				site.fill([-2, WALL.y0 + 1, LOFT - 1], [2, LOFT_EDGE, LOFT - 1]);
				site.fill([-1, LOFT_EDGE, LOFT], [2, LOFT_EDGE, LOFT], site.block(RAILING, FRONT));
				site.clear([-1, WALL.y1, 0], [1, WALL.y1, 2]);
				site.put([0, WALL.y1, EAVES], site.block(WINDOW, FRONT));
				site.fill([-1, WALL.y1, LOFT], [1, WALL.y1, LOFT], site.block(BARS, FRONT));
				site.path([[-2, 2, 0], [-2, LOFT_EDGE, LOFT], [-2, LOFT_EDGE - 1, LOFT]]);
				site.fit('storage', [2, -6, LOFT]);
				site.fit('bed', [1, -6, LOFT]);
				site.fit('spikes', [-1, 0, 0], [1, 2, 0]);
			},
			spots: [{ name: 'Hay loft', at: [0, -4, LOFT] }],
		},
		{
			day: 14,
			note: 'Cobblestone walls under the same wood roof, and a silo. Climb it from the loft to shoot at the field.',
			build(site) {
				site.upgrade(COBBLESTONE, ([, , z]) => z < EAVES);
				stack(site, rim(2, SILO), 0, SILO_TOP - 1);
				for (const z of [LOFT - 1, SILO_TOP - 1]) stack(site, disc(2, SILO), z);
				roundRailing(site, 2, SILO_TOP, SILO);
				const [x, y] = SILO;
				for (const dx of [-1, 1]) for (const dy of [-1, 1]) if (dx + dy) site.put([x + dx * 2, y + dy, SILO_TOP], site.block(POLE));
				site.fill([x, y, SILO_TOP], [x, y, SILO_TOP + 2], site.block(POLE));
				site.clear([x, y + 2, SILO_TOP], [x, y + 2, SILO_TOP + 1]);
				site.material = WOOD;
				hipRoof(site, square(2, SILO), SILO_TOP + 3);
				site.put([x, y, SILO_TOP + 3]);
				site.material = COBBLESTONE;
				site.clear([WALL.x1, y, LOFT], [WALL.x1, y, LOFT + 1]);
				site.clear([x, y - 1, LOFT], [x, y - 1, SILO_TOP - 1]);
				site.fit('ladder', [x, y - 1, LOFT], [x, y - 1, SILO_TOP - 1]);
			},
			spots: [{ name: 'Hay loft', at: [0, -4, LOFT] }, { name: 'Silo', at: [5, -3, SILO_TOP] }],
		},
	],
};
