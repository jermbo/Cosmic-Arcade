/** A seated pilgrim of stone, with a bowl. The face wore away long ago. */
import type { Kit, Paint } from '../sculpt/kit.ts';
import { block, carve, limb, loft } from '../sculpt/shapes.ts';
import type { Random } from '../sculpt/random.ts';
import { hood } from './figure-parts.ts';
import { weather } from './masonry.ts';

const STONE = '#80837c';

export function carveStatue(kit: Kit, random: Random) {
	const finish = { color: STONE, vary: 0.07, paint: weather as Paint };
	const add: AddStone = (geometry, placement) => kit.add('stone', geometry, { ...finish, ...placement });

	add(block(1.9, 0.3, 1.35, { cut: 0.05, rough: 0.015, random }), { at: [0, 0.15, 0.1] });
	add(block(1.55, 0.28, 1.1, { cut: 0.05, rough: 0.012, random }), { at: [0, 0.43, 0.05] });
	add(block(1.15, 2.1, 0.3, { cut: 0.07, rough: 0.015, random }), { at: [0, 1.6, -0.36] });

	carveLap(add);
	add(loft([
		{ y: 1.12, rx: 0.31, rz: 0.24, z: -0.04 },
		{ y: 1.45, rx: 0.27, rz: 0.21, z: -0.05 },
		{ y: 1.78, rx: 0.34, rz: 0.22, z: -0.06 },
		{ y: 1.93, rx: 0.32, rz: 0.19, z: -0.05 },
		{ y: 2.06, rx: 0.17, rz: 0.15, z: -0.02 },
	], { sides: 12 }));
	for (const side of [-1, 1]) carveArm(add, side);
	add(loft([{ y: 1.4, rx: 0.07 }, { y: 1.43, rx: 0.15 }, { y: 1.52, rx: 0.2 }, { y: 1.54, rx: 0.175 }, { y: 1.47, rx: 0.1 }], { sides: 12 }), { at: [0, 0, 0.47] });
	carveHead(kit, add);
}

type AddStone = (geometry: Parameters<Kit['add']>[1], placement?: object) => void;

/** Two knees under one heavy robe. The cloth hangs from them in deep folds. */
function carveLap(add: AddStone) {
	for (const side of [-1, 1]) {
		add(limb([[side * 0.17, 1.14, -0.1], [side * 0.21, 1.17, 0.2], [side * 0.22, 1.1, 0.47]], [0.19, 0.18, 0.15], { sides: 8, steps: 5 }));
		add(loft([
			{ y: 0.56, rx: 0.235, rz: 0.2, x: side * 0.24, z: 0.42, fold: 0.15 },
			{ y: 0.85, rx: 0.18, rz: 0.16, x: side * 0.23, z: 0.42, fold: 0.12 },
			{ y: 1.14, rx: 0.15, rz: 0.14, x: side * 0.22, z: 0.42, fold: 0.03 },
		], { sides: 20, folds: 10 }));
		add(carve([[side * 0.16, 0.57, 0.55], [side * 0.3, 0.57, 0.55], [side * 0.18, 0.57, 0.72], [side * 0.27, 0.57, 0.72], [side * 0.23, 0.66, 0.58]]));
	}
	// The cloth between the knees sags.
	add(loft([{ y: 0.57, rx: 0.15, rz: 0.12, z: 0.36, fold: 0.2 }, { y: 0.9, rx: 0.13, rz: 0.1, z: 0.33, fold: 0.16 }, { y: 1.12, rx: 0.12, rz: 0.12, z: 0.26 }], { sides: 14, folds: 7 }));
}

/** Wide sleeves, and thin hands that hold the bowl from below. */
function carveArm(add: AddStone, side: number) {
	add(limb([[side * 0.29, 1.85, -0.05], [side * 0.4, 1.56, 0.0], [side * 0.36, 1.37, 0.16], [side * 0.22, 1.4, 0.36]], [0.1, 0.12, 0.125, 0.1], { sides: 8, steps: 8 }));
	// The open end of the sleeve hangs down.
	add(carve([[side * 0.36, 1.42, 0.14], [side * 0.27, 1.44, 0.33], [side * 0.2, 1.4, 0.36], [side * 0.34, 1.12, 0.2], [side * 0.27, 1.08, 0.31], [side * 0.3, 1.38, 0.1]]));
	add(limb([[side * 0.24, 1.4, 0.33], [side * 0.17, 1.4, 0.42], [side * 0.09, 1.385, 0.5]], [0.055, 0.05, 0.028], { sides: 6, steps: 4 }));
}

/** The head is bowed. Rain took the eyes and the mouth, and left the brow and the nose. */
function carveHead(kit: Kit, add: AddStone) {
	kit.inside({ at: [0, 2.23, 0.06], turn: [0.42, 0.1, 0.04] }, () => {
		add(loft([
			{ y: -0.185, rx: 0.045, rz: 0.05, z: 0.055 },
			{ y: -0.13, rx: 0.08, rz: 0.085, z: 0.04 },
			{ y: -0.03, rx: 0.105, rz: 0.105, z: 0.02 },
			{ y: 0.045, rx: 0.11, rz: 0.12, z: 0.015 },
			{ y: 0.13, rx: 0.085, rz: 0.09, z: 0.0 },
		], { sides: 12 }));
		add(carve([[-0.012, 0.045, 0.125], [0.012, 0.045, 0.125], [-0.024, -0.05, 0.12], [0.024, -0.05, 0.12], [0, -0.042, 0.158], [0, 0.03, 0.142]]));
		add(carve([[-0.085, 0.04, 0.085], [0.085, 0.04, 0.085], [0, 0.036, 0.143], [-0.08, 0.068, 0.085], [0.08, 0.068, 0.085], [0, 0.07, 0.132]]));
		add(hood({ width: 0.152, height: 0.2, depth: 0.32, overhang: 0.075 }), { at: [0, -0.01, -0.02] });
	});
	// The hood runs down into a collar over the shoulders.
	add(loft([{ y: 1.86, rx: 0.35, rz: 0.235, z: -0.04, fold: 0.05 }, { y: 1.98, rx: 0.26, rz: 0.2, z: -0.03, fold: 0.03 }, { y: 2.08, rx: 0.165, rz: 0.155, z: 0.0 }], { sides: 20, folds: 5 }));
}
