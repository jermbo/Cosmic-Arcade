/** The people who come to the shop. They are made from the waist up, and they show what they think of a price. */
import * as THREE from 'three';
import type { CustomerId } from '../core/customers.ts';
import type { Mood } from '../core/trade.ts';
import { createKit, type Kit } from '../sculpt/kit.ts';
import { createRandom, type Random } from '../sculpt/random.ts';
import { block, carve, limb, loft, skin, type Point } from '../sculpt/shapes.ts';
import { hood } from './figure-parts.ts';
import type { Materials } from './materials.ts';

interface Look {
	skin: string;
	hair: string;
	/** The robe or the coat. */
	wool: string;
	/** The cape or the shawl over it. */
	mantle: string;
	glove: string;
	head: 'hood' | 'mail' | 'mask' | 'scarf';
	hasBeard?: boolean;
	hasArmor?: boolean;
	/** Across and up, against the grave keeper. */
	build: [number, number];
	faceWidth: number;
}

const LOOKS: Record<CustomerId, Look> = {
	keeper: { skin: '#8d6c57', hair: '#76726b', wool: '#333b3e', mantle: '#3d4a4b', glove: '#54402f', head: 'hood', hasBeard: true, build: [1, 1], faceWidth: 1 },
	knight: { skin: '#8a6750', hair: '#3b2a20', wool: '#4a2f30', mantle: '#5a3835', glove: '#4b3a2c', head: 'mail', hasArmor: true, build: [0.98, 1.03], faceWidth: 0.92 },
	collector: { skin: '#2b2426', hair: '#1a1517', wool: '#2a2230', mantle: '#392c42', glove: '#1f1a20', head: 'mask', build: [0.86, 1.06], faceWidth: 1.02 },
	herbalist: { skin: '#7a5642', hair: '#4a3d35', wool: '#4d4a38', mantle: '#6b5a38', glove: '#5c4a36', head: 'scarf', build: [0.9, 0.95], faceWidth: 0.9 },
};

/**
 * Half of a face, from the chin up. Each row starts at the middle of the face
 * and goes round to the back of the head: [across, forward] in metres.
 */
const FACE: { y: number; half: [number, number][] }[] = [
	{ y: -0.135, half: [[0, 0.066], [0.018, 0.06], [0.034, 0.038], [0.046, 0], [0.045, -0.05], [0, -0.07]] },
	{ y: -0.118, half: [[0, 0.1], [0.021, 0.093], [0.041, 0.06], [0.056, 0.004], [0.054, -0.055], [0, -0.085]] },
	{ y: -0.088, half: [[0, 0.099], [0.023, 0.092], [0.047, 0.066], [0.064, 0.01], [0.062, -0.06], [0, -0.095]] },
	{ y: -0.063, half: [[0, 0.108], [0.021, 0.096], [0.05, 0.074], [0.069, 0.014], [0.067, -0.062], [0, -0.1]] },
	{ y: -0.048, half: [[0, 0.137], [0.019, 0.1], [0.053, 0.081], [0.072, 0.016], [0.07, -0.063], [0, -0.102]] },
	{ y: -0.026, half: [[0, 0.127], [0.016, 0.099], [0.056, 0.085], [0.074, 0.018], [0.072, -0.064], [0, -0.104]] },
	{ y: 0.002, half: [[0, 0.11], [0.015, 0.086], [0.05, 0.071], [0.075, 0.02], [0.074, -0.064], [0, -0.106]] },
	{ y: 0.024, half: [[0, 0.106], [0.024, 0.104], [0.056, 0.085], [0.076, 0.02], [0.075, -0.064], [0, -0.106]] },
	{ y: 0.068, half: [[0, 0.096], [0.025, 0.093], [0.053, 0.073], [0.072, 0.014], [0.07, -0.06], [0, -0.098]] },
	{ y: 0.108, half: [[0, 0.06], [0.022, 0.056], [0.042, 0.04], [0.054, 0], [0.05, -0.05], [0, -0.075]] },
];

/** Where the head turns on the neck. */
const NECK: Point = [0.02, 1.5, 0.02];
const BROW_HEIGHT = 0.159;
const COUNTER_SPOT = new THREE.Vector3(0.04, 0, -1.28);
const DOOR_SPOT = new THREE.Vector3(2.3, 0, -2.5);
const WALK_SECONDS = 1.3;

/** Degrees of leaning, turning and frowning. Small numbers: these are quiet people. */
const MOODS: Record<Mood | 'calm', { lean: number; turn: number; tilt: number; frown: number; raise: number }> = {
	calm: { lean: 0, turn: -0.06, tilt: 0.1, frown: -0.06, raise: 0 },
	pleased: { lean: 0.085, turn: 0.02, tilt: 0.02, frown: -0.1, raise: 0.007 },
	unsure: { lean: 0, turn: -0.12, tilt: 0.2, frown: 0.12, raise: -0.001 },
	insulted: { lean: -0.11, turn: -0.42, tilt: 0.02, frown: 0.42, raise: -0.004 },
};

export interface CustomerFigure {
	object: THREE.Group;
	show(mood: Mood | 'calm'): void;
	leave(): void;
	/** Returns true while the customer walks. */
	update(time: number, seconds: number): boolean;
	readonly isGone: boolean;
}

export type MakeCustomer = (id: CustomerId) => CustomerFigure;

export function createCustomerMaker(materials: Materials): MakeCustomer {
	const carved = new Map<CustomerId, Parts>();
	return (id) => {
		const parts = carved.get(id) ?? carveCustomer(materials, LOOKS[id]);
		carved.set(id, parts);
		return bringToLife(parts, LOOKS[id]);
	};
}

interface Parts {
	body: THREE.Group;
	head: THREE.Group;
	brows: THREE.Group[];
}

function carveCustomer(materials: Materials, look: Look): Parts {
	const random = createRandom(77);
	const [body, head] = [createKit(materials, 21), createKit(materials, 22)];
	addCoat(body, look);
	addArms(body, random, look);
	head.inside({ at: [0, 0.13, 0.03], size: [1.06 * look.faceWidth, 1.06, 1.06] }, () => addHead(head, random, look));
	const brows = look.head === 'mask' ? [] : [-1, 1].map((side) => {
		const brow = createKit(materials, 23);
		brow.add('cloth', carve([[side * -0.02, -0.006, 0.006], [side * 0.002, 0.003, 0.007], [side * 0.031, -0.007, -0.018], [side * -0.018, 0.004, 0.004], [side * 0.004, 0.011, 0], [side * 0.002, -0.003, 0.012]]), { color: look.hair, vary: 0.08 });
		return brow.finish();
	});
	return { body: body.finish(), head: head.finish(), brows };
}

function bringToLife(parts: Parts, { build, faceWidth }: Look): CustomerFigure {
	const object = new THREE.Group();
	const figure = new THREE.Group();
	const head = new THREE.Group();
	head.position.set(...NECK);
	head.add(parts.head.clone());
	const brows = parts.brows.map((shape, index) => {
		const brow = shape.clone();
		const side = index ? 1 : -1;
		brow.position.set(side * 0.034 * faceWidth, BROW_HEIGHT, 0.137);
		head.add(brow);
		return { brow, side };
	});
	figure.add(parts.body.clone(), head);
	figure.scale.set(build[0], build[1], build[0]);
	object.add(figure);

	let wanted = MOODS.calm;
	const now = { ...MOODS.calm };
	let walked = 0;
	let isLeaving = false;

	return {
		object,
		get isGone() { return isLeaving && walked <= 0; },
		show: (mood) => { wanted = MOODS[mood]; },
		leave: () => { isLeaving = true; },
		update(time, seconds) {
			walked = Math.min(1, Math.max(0, walked + (seconds / WALK_SECONDS) * (isLeaving ? -1 : 1)));
			const isWalking = isLeaving || walked < 1;
			const way = 1 - (1 - walked) ** 2;
			object.position.lerpVectors(DOOR_SPOT, COUNTER_SPOT, way);
			object.position.y = isWalking ? Math.abs(Math.sin(walked * Math.PI * 4)) * 0.025 : 0;
			object.rotation.y = (1 - way) * (isLeaving ? 1.5 : -1.1);
			const ease = 1 - Math.exp(-5 * seconds);
			for (const part of ['lean', 'turn', 'tilt', 'frown', 'raise'] as const) now[part] += (wanted[part] - now[part]) * ease;
			figure.rotation.x = now.lean;
			figure.position.y = Math.sin(time * 1.2) * 0.0035;
			head.rotation.set(now.tilt + Math.sin(time * 0.7) * 0.012, now.turn + Math.sin(time * 0.43) * 0.02, 0.03);
			for (const { brow, side } of brows) {
				brow.rotation.z = side * now.frown;
				brow.position.y = BROW_HEIGHT + now.raise;
			}
			return isWalking;
		},
	};
}

// --- The head -----------------------------------------------------------------------

function addHead(kit: Kit, random: Random, look: Look) {
	const rows = FACE.map(({ y, half }) => {
		const right = half.map(([x, z]) => new THREE.Vector3(x, y, z));
		const left = half.slice(1, -1).map(([x, z]) => new THREE.Vector3(-x, y, z)).reverse();
		return [...left, ...right];
	});
	const underside = (color: THREE.Color, _: THREE.Vector3, normal: THREE.Vector3) => { if (normal.y < -0.2) color.multiplyScalar(0.8); };
	kit.add('skin', skin(rows, { wrap: true, capped: true }), { color: look.skin, vary: 0.055, paint: underside });
	if (look.head === 'mask') addMask(kit, rows);
	else addEyes(kit, look.skin);
	if (look.hasBeard) addBeard(kit, random, look.hair);
	addHeadwear(kit, look);
}

function addEyes(kit: Kit, skinColor: string) {
	const lid = new THREE.Color(skinColor).multiplyScalar(0.84);
	for (const side of [-1, 1]) {
		kit.add('skin', block(0.024, 0.0085, 0.012, { cut: 0.0035 }), { at: [side * 0.031, 0.0045, 0.0775], turn: [0, side * 0.3, side * -0.06], color: '#a89c88', vary: 0 });
		kit.add('unlit', block(0.0095, 0.0085, 0.006, { cut: 0.003 }), { at: [side * 0.03, 0.0045, 0.084], color: '#17120e', vary: 0 });
		kit.add('glow', block(0.0025, 0.0025, 0.002, { cut: 0.0008 }), { at: [side * 0.03 - 0.0022, 0.0067, 0.088], color: '#e8c08c', vary: 0 });
		// Heavy lids. They make the look tired, not surprised.
		kit.add('skin', carve([[side * 0.014, 0.012, 0.088], [side * 0.05, 0.009, 0.078], [side * 0.032, 0.0085, 0.0935], [side * 0.016, 0.022, 0.1], [side * 0.052, 0.019, 0.084], [side * 0.03, 0.022, 0.1]]), { color: lid, vary: 0.04 });
	}
}

/** A calm brass face, a little larger than the one behind it. */
function addMask(kit: Kit, face: THREE.Vector3[][]) {
	const front = face.map((row) => row.slice(2, 7).map((point) => new THREE.Vector3(point.x * 1.1, point.y * 1.05 + 0.002, point.z * 1.04 + 0.012)));
	kit.add('brass', skin(front), { color: '#6d5330', vary: 0.06 });
	for (const side of [-1, 1]) {
		kit.add('unlit', carve([[side * 0.014, 0.0, 0.099], [side * 0.052, 0.008, 0.088], [side * 0.03, 0.013, 0.106], [side * 0.034, -0.006, 0.1], [side * 0.03, 0.002, 0.08]]), { color: '#050404', vary: 0 });
		// One line of silver runs down from each eye.
		kit.add('iron', limb([[side * 0.034, -0.01, 0.106], [side * 0.036, -0.045, 0.106], [side * 0.03, -0.085, 0.11]], [0.0022, 0.0016], { sides: 4, steps: 5 }), { color: '#c9cdca' });
	}
	kit.add('unlit', block(0.03, 0.0024, 0.004, { cut: 0.001 }), { at: [0, -0.082, 0.1175], color: '#120d08', vary: 0 });
}

function addHeadwear(kit: Kit, { head, mantle, hair, glove }: Look) {
	switch (head) {
		case 'hood':
		case 'mask':
			kit.add('cloth', hood({ width: 0.114, height: 0.152, depth: 0.28, overhang: 0.06 }), { at: [0, -0.008, -0.004], color: mantle, vary: 0.09 });
			kit.add('cloth', hood({ width: 0.104, height: 0.14, depth: 0.26, overhang: 0.05 }), { at: [0, -0.01, -0.008], color: '#1d2122', vary: 0.05 });
			return;
		case 'mail':
			kit.add('iron', hood({ width: 0.092, height: 0.131, depth: 0.2, overhang: 0 }), { at: [0, 0, -0.02], color: '#7d8180', vary: 0.22 });
			kit.add('cloth', hood({ width: 0.083, height: 0.121, depth: 0.19, overhang: 0 }), { at: [0, 0.001, -0.012], color: glove, vary: 0.1 });
			kit.add('iron', loft([{ y: -0.19, rx: 0.12, rz: 0.11 }, { y: -0.14, rx: 0.085, rz: 0.088 }, { y: -0.1, rx: 0.078, rz: 0.074, z: -0.012 }], { sides: 12 }), { color: '#737776', vary: 0.22 });
			return;
		case 'scarf':
			kit.add('cloth', hood({ width: 0.088, height: 0.134, depth: 0.21, overhang: 0.008 }), { at: [0, 0.004, -0.014], color: mantle, vary: 0.08 });
			kit.add('cloth', hood({ width: 0.08, height: 0.123, depth: 0.19, overhang: 0.004 }), { at: [0, 0.004, -0.006], color: hair, vary: 0.1 });
			kit.add('cloth', loft([{ y: -0.2, rx: 0.115, rz: 0.115 }, { y: -0.155, rx: 0.088, rz: 0.098, fold: 0.06 }, { y: -0.12, rx: 0.074, rz: 0.08, z: -0.004 }], { sides: 14, folds: 5 }), { color: mantle, vary: 0.1 });
			for (const side of [-1, 1]) kit.add('cloth', limb([[side * 0.006, 0.1, 0.075], [side * 0.042, 0.074, 0.078], [side * 0.068, 0.02, 0.05]], [0.006, 0.011, 0.003], { sides: 5, steps: 5 }), { color: hair, vary: 0.1 });
	}
}

/** One full beard, cut in locks, with a moustache over it. */
function addBeard(kit: Kit, random: Random, color: string) {
	const hair = { color, vary: 0.1 };
	kit.add('cloth', loft([
		{ y: -0.275, rx: 0.008, z: 0.074 },
		{ y: -0.235, rx: 0.028, rz: 0.02, z: 0.072, fold: 0.16 },
		{ y: -0.18, rx: 0.047, rz: 0.034, z: 0.066, fold: 0.13 },
		{ y: -0.125, rx: 0.06, rz: 0.05, z: 0.056, fold: 0.1 },
		{ y: -0.088, rx: 0.068, rz: 0.066, z: 0.036, fold: 0.05 },
		{ y: -0.045, rx: 0.077, rz: 0.05, z: 0.018 },
		{ y: 0.004, rx: 0.079, rz: 0.03, z: 0.006 },
	], { sides: 18, folds: 9 }), hair);
	for (const side of [-1, 1]) {
		const points: Point[] = [[side * 0.004, -0.06, 0.112], [side * 0.03, -0.071, 0.105], [side * 0.05, -0.105 + random.around(0.004), 0.092]];
		kit.add('cloth', limb(points, [0.009, 0.0135, 0.002], { sides: 6, steps: 5 }), hair);
	}
}

// --- The body -----------------------------------------------------------------------

function addCoat(kit: Kit, { wool, mantle, hasArmor }: Look) {
	const damp = (color: THREE.Color, middle: THREE.Vector3, normal: THREE.Vector3) => { if (normal.y > 0.4 && middle.y > 1.32) color.multiplyScalar(0.75); };
	kit.add('cloth', loft([
		{ y: 0.45, rx: 0.3, rz: 0.22, fold: 0.1 },
		{ y: 0.95, rx: 0.235, rz: 0.17, fold: 0.08 },
		{ y: 1.2, rx: 0.225, rz: 0.15, fold: 0.04 },
		{ y: 1.42, rx: 0.17, rz: 0.12 },
	], { sides: 30, folds: 10 }), { color: wool, vary: 0.07 });
	kit.add('wood', loft([{ y: 0.985, rx: 0.247, rz: 0.183 }, { y: 1.025, rx: 0.243, rz: 0.18 }], { sides: 14 }), { color: '#3b2f26' });
	if (hasArmor) {
		addPlates(kit);
		return;
	}
	// A short cape over the shoulders, heavy with rain. Its folds fall from the collar.
	kit.add('cloth', loft([
		{ y: 1.13, rx: 0.287, rz: 0.212, fold: 0.1 },
		{ y: 1.27, rx: 0.268, rz: 0.183, fold: 0.07 },
		{ y: 1.395, rx: 0.225, rz: 0.142, fold: 0.03 },
		{ y: 1.455, rx: 0.155, rz: 0.12 },
		{ y: 1.5, rx: 0.112, rz: 0.112, z: 0.012 },
		{ y: 1.55, rx: 0.098, rz: 0.098, z: 0.02 },
	], { sides: 36, folds: 9 }), { color: mantle, vary: 0.08, paint: damp });
}

/** Old plate over a surcoat: dented, and well kept. */
function addPlates(kit: Kit) {
	const steel = { color: '#848988', vary: 0.14 };
	kit.add('iron', loft([{ y: 1.36, rx: 0.2, rz: 0.15 }, { y: 1.44, rx: 0.165, rz: 0.13 }, { y: 1.5, rx: 0.085, rz: 0.085 }], { sides: 12 }), steel);
	for (const side of [-1, 1]) {
		for (const [y, radius, x] of [[1.25, 0.088, 0.262], [1.31, 0.1, 0.25], [1.37, 0.095, 0.225]]) {
			kit.add('iron', loft([{ y: y - 0.03, rx: radius, x: side * x }, { y: y + 0.035, rx: radius * 0.9, x: side * (x - 0.012) }, { y: y + 0.08, rx: radius * 0.38, x: side * (x - 0.035) }], { sides: 9 }), steel);
		}
	}
	// A strap across the chest, and the pin of a lord who is gone.
	kit.add('wood', limb([[-0.17, 1.38, 0.13], [0, 1.24, 0.172], [0.19, 1.06, 0.15]], [0.017], { sides: 4, steps: 7 }), { color: '#3a2c21' });
	kit.add('brass', loft([{ y: 0, rx: 0.024 }, { y: 0.012, rx: 0.018 }], { sides: 6 }), { at: [0.005, 1.236, 0.182], turn: [Math.PI / 2, 0, 0], color: '#a37c3f' });
}

function addArms(kit: Kit, random: Random, look: Look) {
	const sleeve = { color: look.wool, vary: 0.09 };
	kit.add('cloth', limb([[-0.215, 1.31, 0.0], [-0.29, 1.13, 0.12], [-0.215, 1.07, 0.4]], [0.075, 0.075, 0.062], { sides: 8, steps: 7 }), sleeve);
	kit.add('cloth', limb([[0.215, 1.31, 0.0], [0.295, 1.13, 0.12], [0.2, 1.075, 0.38]], [0.075, 0.075, 0.062], { sides: 8, steps: 7 }), sleeve);
	const reach = 1 / look.build[0];
	const top = 1.012 / look.build[1];
	kit.inside({ at: [-0.19, top, 0.475 * reach], turn: [0, 0.35, 0], size: 1.05 }, () => addHand(kit, random, 1, look));
	kit.inside({ at: [0.175, top, 0.455 * reach], turn: [0, -0.5, 0], size: 1.05 }, () => addHand(kit, random, -1, look));
}

/** A hand that rests on the counter, in a glove with open fingers. `thumb` is the side of the thumb. */
function addHand(kit: Kit, random: Random, thumb: number, { skin: skinColor, glove }: Look) {
	const leather = { color: glove, vary: 0.09 };
	kit.add('skin', loft([{ y: -0.075, rx: 0.036, rz: 0.03 }, { y: -0.03, rx: 0.036, rz: 0.025 }], { sides: 7 }), { turn: [Math.PI / 2, 0, 0], ...leather });
	kit.add('skin', carve([[-0.034, -0.006, -0.03], [0.034, -0.006, -0.03], [-0.03, 0.03, -0.03], [0.03, 0.03, -0.03], [-0.042, -0.006, 0.042], [0.042, -0.006, 0.042], [-0.036, 0.022, 0.044], [0.036, 0.022, 0.044], [0, 0.031, 0.03]]), leather);
	for (let finger = 0; finger < 4; finger++) {
		const x = -0.03 + finger * 0.02;
		const reach = [0.052, 0.063, 0.06, 0.046][finger] + random.around(0.003);
		const curl = 0.018;
		kit.add('skin', limb([[x, 0.009, 0.036], [x * 1.06, curl, 0.036 + reach * 0.5], [x * 1.05, 0.004, 0.036 + reach]], [0.0112, 0.0108, 0.0085], { sides: 6, steps: 5 }), { color: skinColor, vary: 0.07 });
		kit.add('skin', limb([[x, 0.009, 0.034], [x * 1.08, 0.018, 0.053]], [0.0126, 0.0124], { sides: 6, steps: 1 }), leather);
	}
	kit.add('skin', limb([[thumb * 0.034, 0.006, -0.012], [thumb * 0.06, 0.014, 0.014], [thumb * 0.058, 0.001, 0.045]], [0.0125, 0.0115, 0.008], { sides: 6, steps: 5 }), { color: skinColor, vary: 0.07 });
}
