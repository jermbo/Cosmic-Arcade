/** The Bearer: very tall, wound in burial cloth. It carries a lantern that went out long ago. */
import * as THREE from 'three';
import type { Kit } from '../sculpt/kit.ts';
import type { Random } from '../sculpt/random.ts';
import { carve, limb, loft, skin, type Point } from '../sculpt/shapes.ts';
import { hood } from './figure-parts.ts';

const CLOTH = '#7f7c6e';
const SKIN = '#5b5d55';

export function forgeBearer(body: Kit, arms: Kit, random: Random) {
	const soiled = (color: THREE.Color, middle: THREE.Vector3) => color.multiplyScalar(THREE.MathUtils.clamp(0.45 + middle.y * 0.36, 0.45, 1));
	const cloth = { color: CLOTH, vary: 0.1, paint: soiled };
	body.add('cloth', loft([
		{ y: 0.02, rx: 0.37, rz: 0.33, fold: 0.2 },
		{ y: 0.5, rx: 0.29, rz: 0.25, fold: 0.15 },
		{ y: 1.1, rx: 0.215, rz: 0.17, fold: 0.09 },
		{ y: 1.5, rx: 0.235, rz: 0.17, fold: 0.05 },
		{ y: 1.8, rx: 0.25, rz: 0.15, fold: 0.03 },
		{ y: 1.94, rx: 0.13, rz: 0.12, z: 0.03 },
	], { sides: 26, folds: 13 }), cloth);
	hangStrips(body, random, cloth);
	bindRopes(body);

	// The head hangs forward. Inside the hood there is only the dark.
	body.inside({ at: [0, 2.1, 0.14], turn: [0.42, 0.06, 0.1] }, () => {
		body.add('cloth', hood({ width: 0.142, height: 0.2, depth: 0.33, overhang: 0.09 }), cloth);
		body.add('unlit', loft([{ y: -0.2, rx: 0.06 }, { y: -0.05, rx: 0.118 }, { y: 0.09, rx: 0.115 }, { y: 0.16, rx: 0.05 }], { sides: 10 }), { at: [0, 0, 0.0], color: '#040606', vary: 0 });
		body.add('skin', carve([[-0.03, -0.17, 0.1], [0.03, -0.17, 0.1], [-0.045, -0.1, 0.09], [0.045, -0.1, 0.09], [0, -0.165, 0.128], [0, -0.1, 0.122]]), { color: SKIN, vary: 0.1 });
	});

	for (const side of [-1, 1]) addArm(arms, side);
	carryDeadLantern(arms);
}

function hangStrips(kit: Kit, random: Random, finish: object) {
	for (let strip = 0; strip < 9; strip++) {
		const angle = (strip / 9) * Math.PI * 2 + random.around(0.2);
		const top = random.between(1.0, 1.65);
		const length = random.between(0.5, 0.95);
		const rows = [0, 1, 2, 3].map((level) => {
			const drop = 1 - level / 3;
			const out = 0.215 + drop * 0.13;
			return [-1, 1].map((side) => new THREE.Vector3(Math.sin(angle + side * 0.13 * (1 - drop * 0.5)) * out * 1.12, top - drop * length, Math.cos(angle + side * 0.13 * (1 - drop * 0.5)) * out));
		});
		kit.add('cloth', skin(rows), { ...finish, color: random.pick(['#8b8877', '#6d6a5e', '#767263']) });
	}
}

function bindRopes(kit: Kit) {
	for (const [y, rx, rz] of [[1.12, 0.232, 0.186], [1.17, 0.235, 0.188], [1.88, 0.2, 0.15]]) {
		const ring = Array.from({ length: 13 }, (_, step): Point => [Math.sin((step / 12) * Math.PI * 2) * rx, y + Math.sin(step * 1.9) * 0.012, Math.cos((step / 12) * Math.PI * 2) * rz]);
		kit.add('wood', limb(ring, [0.013], { sides: 5, steps: 20 }), { color: '#4a3f30' });
	}
}

/** Too long, and too thin. One hand reaches, the other holds the chain. */
function addArm(kit: Kit, side: number) {
	const wrist: Point = side < 0 ? [-0.3, 1.13, 0.52] : [0.36, 1.22, 0.42];
	const elbow: Point = [side * 0.46, 1.3, 0.1];
	kit.add('cloth', limb([[side * 0.21, 1.78, 0], [side * 0.36, 1.55, 0.03], elbow], [0.085, 0.09, 0.11], { sides: 8, steps: 5 }), { color: CLOTH, vary: 0.1 });
	kit.add('skin', limb([elbow, wrist], [0.035, 0.026], { sides: 6, steps: 2 }), { color: SKIN, vary: 0.12 });
	for (let finger = 0; finger < 4; finger++) {
		const spread = (finger - 1.5) * 0.026;
		const [x, y, z] = wrist;
		const tip: Point = side < 0 ? [x + spread * 1.9, y - 0.12, z + 0.2] : [x + spread * 0.5, y - 0.06, z + 0.03];
		kit.add('skin', limb([wrist, [x + spread, y + 0.015, z + 0.08], tip], [0.014, 0.012, 0.004], { sides: 5, steps: 5 }), { color: SKIN, vary: 0.1 });
	}
}

function carryDeadLantern(kit: Kit) {
	const iron = { color: '#57564f', vary: 0.14 };
	const [x, z] = [0.36, 0.47];
	kit.add('iron', limb([[x, 1.2, z], [x + 0.01, 1.0, z]], [0.009], { sides: 4, steps: 2 }), iron);
	kit.inside({ at: [x + 0.01, 0.62, z], turn: [0.05, 0.4, 0.07], size: 1.45 }, () => {
		kit.add('iron', loft([{ y: 0, rx: 0.07 }, { y: 0.02, rx: 0.085 }, { y: 0.035, rx: 0.06 }], { sides: 6 }), iron);
		for (let bar = 0; bar < 6; bar++) {
			const angle = (bar / 6) * Math.PI * 2;
			kit.add('iron', limb([[Math.sin(angle) * 0.068, 0.03, Math.cos(angle) * 0.068], [Math.sin(angle) * 0.068, 0.19, Math.cos(angle) * 0.068]], [0.006], { sides: 4, steps: 1 }), iron);
		}
		kit.add('unlit', loft([{ y: 0.035, rx: 0.055 }, { y: 0.185, rx: 0.055 }], { sides: 6 }), { color: '#0b1212', vary: 0.1 });
		kit.add('iron', loft([{ y: 0.185, rx: 0.09 }, { y: 0.2, rx: 0.085 }, { y: 0.25, rx: 0.03 }, { y: 0.27, rx: 0.012 }], { sides: 6 }), iron);
	});
}
