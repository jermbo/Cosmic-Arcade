// Stairs on all four sides. Four ways become two, and two become one, so it does not matter where they come from.
import { CONCRETE, cornersOf, FRONT, grow, hipRoof, ROUND, square, stack, STEEL, BACK } from '../sample-kit.ts';
import type { Sample } from '../sample-kit.ts';

/** Too high to climb, and low enough to see over the edge. */
const STEP = 3;
/** Half the width of each step, from the bottom up. */
const [LOW, MIDDLE, HIGH] = [10, 7, 3];
const TOP = STEP * 3;

export const ziggurat: Sample = {
	id: 'ziggurat',
	name: 'The Ziggurat',
	group: 'Late',
	about: 'For a horde from every side. Four stairs lead to the first step, two go on, and only one gets to the top. That last stair is the one you guard.',
	riff: 'Take away one stair at the bottom, and look who walks around. Or hide a storage room inside.',
	size: 41,
	sides: [2, 1, 0, 3],
	days: [
		{
			day: 35,
			note: 'Three steps of concrete, hollow inside, with a small temple on top.',
			build(site) {
				site.material = CONCRETE;
				[LOW, MIDDLE, HIGH].forEach((half, at) => {
					const top = STEP * (at + 1) - 1;
					site.walls([-half, -half, 0], [half, half, top]);
					// The floor of the step goes on to the wall of the next one.
					for (let ring = half - 1; ring > half - 4; ring--) site.walls([-ring, -ring, top], [ring, ring, top]);
				});
				site.fill([-HIGH, -HIGH, TOP - 1], [HIGH, HIGH, TOP - 1]);

				const [foot, edge] = [LOW + 5, LOW];
				site.path([[0, foot, 0], [0, edge + 1, STEP], [0, edge, STEP]]);
				site.path([[0, -foot, 0], [0, -edge - 1, STEP], [0, -edge, STEP]]);
				site.path([[foot, 0, 0], [edge + 1, 0, STEP], [edge, 0, STEP]]);
				site.path([[-foot, 0, 0], [-edge - 1, 0, STEP], [-edge, 0, STEP]]);
				// These two end at the back, so they walk around once more to the last stair in front.
				for (const x of [-MIDDLE - 1, MIDDLE + 1]) site.path([[x, 2, STEP], [x, -4, STEP * 2], [x - Math.sign(x), -4, STEP * 2]]);
				site.path([[0, MIDDLE, STEP * 2], [0, HIGH, TOP]]);

				const temple = square(HIGH);
				stack(site, cornersOf(temple), TOP, TOP + 2, () => site.block(ROUND));
				stack(site, [[-HIGH, 0], [HIGH, 0]], TOP, TOP + 2, () => site.block(ROUND));
				hipRoof(site, grow(temple, 1), TOP + 3);
				site.fit('storage', [2, -2, TOP]);
			},
			spots: [{ name: 'Over the last stair', at: [0, 1, TOP] }],
		},
		{
			day: 42,
			note: 'Steel for the last step and its stair, turrets on the corners of each step, and traps on the way to the last stair.',
			build(site) {
				site.upgrade(STEEL, ([x, y, z]) => z < TOP && z >= STEP * 2 && Math.max(Math.abs(x), Math.abs(y)) <= HIGH + 1);
				for (const [half, z] of [[LOW, STEP], [MIDDLE, STEP * 2]]) {
					for (const [x, y] of cornersOf(square(half))) site.fit('turret', [x, y, z], [x, y, z], y > 0 ? FRONT : BACK);
				}
				for (const x of [-1, 1]) site.fit('blade-trap', [x, MIDDLE - 1, STEP * 2]);
				for (const x of [-5, 5]) site.fit('electric-fence', [x, 0, STEP * 2]);
				site.fit('generator', [1, -2, TOP]);
				site.fit('battery', [0, -2, TOP]);
			},
			spots: [{ name: 'Over the last stair', at: [0, 1, TOP] }],
		},
	],
};
