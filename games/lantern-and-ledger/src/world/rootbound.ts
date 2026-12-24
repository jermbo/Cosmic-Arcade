/** The Rootbound: the roots found a fallen statue, and stood up with its face. */
import type { Kit } from '../sculpt/kit.ts';
import type { Random } from '../sculpt/random.ts';
import { block, carve, limb, loft, type Point } from '../sculpt/shapes.ts';
import { plantFern } from './plants.ts';

const BARK = ['#4a4339', '#3d382f', '#544c40'] as const;
const STONE = '#6f736d';

export function growRootbound(body: Kit, arms: Kit, random: Random) {
	const bark = () => ({ color: random.pick(BARK), vary: 0.15 });
	// Legs: roots that spread over the floor and twist up to the chest.
	for (let root = 0; root < 9; root++) {
		const angle = (root / 9) * Math.PI * 2 + random.around(0.15);
		const reach = random.between(0.42, 0.72);
		const points: Point[] = [
			[Math.sin(angle) * reach, 0.0, Math.cos(angle) * reach * 0.9],
			[Math.sin(angle) * 0.3, 0.16, Math.cos(angle) * 0.27],
			[Math.sin(angle + 0.6) * 0.17, 0.62, Math.cos(angle + 0.6) * 0.15],
			[Math.sin(angle + 1.2) * 0.23, 1.1, Math.cos(angle + 1.2) * 0.17],
			[Math.sin(angle + 1.7) * 0.31, 1.45, Math.cos(angle + 1.7) * 0.17 - 0.04],
			[Math.sin(angle + 1.9) * 0.14, 1.72, Math.cos(angle + 1.9) * 0.1 - 0.02],
		];
		body.add('wood', limb(points, [0.03, 0.085, 0.09, 0.1, 0.095, 0.05], { sides: 6, steps: 18 }), bark());
	}
	body.add('wood', loft([{ y: 0.5, rx: 0.14 }, { y: 1.05, rx: 0.2, rz: 0.16 }, { y: 1.45, rx: 0.27, rz: 0.17 }, { y: 1.65, rx: 0.13 }], { sides: 8 }), { color: '#2e2720', vary: 0.1 });

	// Stones of the wall, still held in its shoulders and ribs.
	const stones: [Point, number][] = [[[-0.33, 1.52, 0.0], 0.26], [[0.31, 1.58, -0.03], 0.22], [[0.06, 1.12, 0.17], 0.17], [[-0.14, 0.82, 0.14], 0.13]];
	for (const [at, size] of stones) body.add('stone', block(size * 1.25, size, size, { cut: size * 0.2, rough: size * 0.08, random }), { at, turn: [random.around(0.5), random.around(0.7), random.around(0.4)], color: STONE });
	for (const [at] of stones.slice(0, 2)) plantFern(body, random, [at[0], at[1] + 0.09, at[2]], 0.24);
	addMask(body);

	for (const side of [-1, 1]) addArm(arms, random, side, bark);
}

/** The worn face of a statue. A crack runs through it, and one half slipped. */
function addMask(kit: Kit) {
	const stone = { color: '#83857d', vary: 0.07 };
	kit.inside({ at: [0.02, 1.79, 0.14], turn: [0.2, -0.08, 0.13], size: 1.25 }, () => {
		for (const side of [-1, 1]) {
			kit.inside({ at: [side * 0.006, side * 0.012, side * 0.004] }, () => {
				kit.add('stone', carve([[0, -0.17, 0.05], [side * 0.05, -0.16, 0.04], [side * 0.105, -0.05, 0.02], [side * 0.112, 0.05, 0.01], [side * 0.08, 0.14, 0.0], [0, 0.17, 0.0], [0, -0.17, -0.02], [side * 0.09, 0, -0.04], [0, 0.15, -0.05], [0, -0.05, 0.085], [side * 0.05, -0.04, 0.075], [side * 0.06, 0.06, 0.066], [0, 0.07, 0.078]]), stone);
				kit.add('unlit', carve([[side * 0.028, 0.012, 0.08], [side * 0.075, 0.016, 0.052], [side * 0.05, 0.036, 0.078], [side * 0.05, -0.008, 0.078], [side * 0.05, 0.01, 0.06]]), { color: '#050605', vary: 0 });
			});
		}
		kit.add('stone', carve([[-0.012, 0.045, 0.078], [0.014, 0.045, 0.078], [-0.022, -0.05, 0.082], [0.024, -0.05, 0.082], [0.002, -0.042, 0.118]]), stone);
	});
}

/** Heavy arms that end in roots, not in hands. */
function addArm(kit: Kit, random: Random, side: number, bark: () => object) {
	const wrist: Point = [side * 0.52, 0.72, 0.32];
	for (let strand = 0; strand < 3; strand++) {
		const wander = () => random.around(0.05);
		kit.add('wood', limb([[side * 0.3 + wander(), 1.5 + wander(), wander()], [side * 0.55 + wander(), 1.3 + wander(), 0.06 + wander()], [side * 0.6 + wander(), 0.98 + wander(), 0.2 + wander()], wrist], [0.08, 0.085, 0.075, 0.06], { sides: 6, steps: 10 }), bark());
	}
	for (let claw = 0; claw < 5; claw++) {
		const spread = (claw - 2) * 0.075;
		kit.add('wood', limb([wrist, [wrist[0] + spread, 0.6, 0.42], [wrist[0] + spread * 1.7, 0.4 + random.around(0.04), 0.5 + random.around(0.05)]], [0.045, 0.028, 0.006], { sides: 5, steps: 6 }), bark());
	}
}
