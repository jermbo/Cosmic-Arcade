/** The Hollow: a suit of armor that kept its watch after the knight was gone. */
import * as THREE from 'three';
import type { Kit, Paint } from '../sculpt/kit.ts';
import { block, carve, limb, loft, skin, type Point } from '../sculpt/shapes.ts';
import { patches, type Random } from '../sculpt/random.ts';
import { addBlade } from './plants.ts';

const STEEL = '#8d9190';
const RUST = new THREE.Color('#6a4029');
const VERDIGRIS = new THREE.Color('#46503c');

const age: Paint = (color, middle) => {
	const wear = patches(middle.x * 2.4, middle.y * 2.2, middle.z * 2.4, 1.6);
	if (wear > 0.55) color.lerp(RUST, (wear - 0.55) * 1.7);
	if (wear < 0.35) color.lerp(VERDIGRIS, (0.35 - wear) * 1.8);
};

/** Stands with both hands on the sword. About two metres tall, facing +z. */
export function forgeHollow(body: Kit, arms: Kit, random: Random) {
	const steel = { color: STEEL, vary: 0.12, paint: age };
	const addTo = (kit: Kit): AddSteel => (geometry, placement) => kit.add('iron', geometry, { ...steel, ...placement });
	const addToBody = addTo(body);

	for (const side of [-1, 1]) addLeg(addToBody, side);
	addBody(body, addToBody);
	for (const side of [-1, 1]) addShoulder(addToBody, side);
	addHelm(body, addToBody);
	addCloak(body, random);
	addMoss(body, random);
	for (const side of [-1, 1]) addArm(addTo(arms), side);
	addSword(arms, addTo(arms));
}

type AddSteel = (geometry: THREE.BufferGeometry, placement?: object) => void;

function addLeg(add: AddSteel, side: number) {
	const x = side * 0.17;
	add(carve([[x - 0.07, 0, -0.1], [x + 0.07, 0, -0.1], [x - 0.08, 0, 0.12], [x + 0.08, 0, 0.12], [x + side * 0.02, 0, 0.27], [x - 0.05, 0.13, -0.08], [x + 0.05, 0.13, -0.08], [x - 0.05, 0.12, 0.06], [x + 0.05, 0.12, 0.06]]));
	add(loft([{ y: 0.09, rx: 0.065, rz: 0.075, x }, { y: 0.32, rx: 0.095, rz: 0.1, x, z: -0.015, keel: 0.02 }, { y: 0.52, rx: 0.075, rz: 0.08, x, keel: 0.02 }], { sides: 8 }));
	add(loft([{ y: 0.47, rx: 0.07, x, z: 0.02 }, { y: 0.54, rx: 0.1, x, z: 0.035, keel: 0.03 }, { y: 0.62, rx: 0.075, x, z: 0.02 }], { sides: 8 }));
	add(loft([{ y: 0.58, rx: 0.085, x }, { y: 0.8, rx: 0.115, x: x * 0.95 }, { y: 1.0, rx: 0.12, x: x * 0.85 }], { sides: 8 }));
}

function addBody(kit: Kit, add: AddSteel) {
	// Hoops of the skirt, each one over the next.
	const hoops = [[0.8, 0.29], [0.89, 0.27], [0.98, 0.25]];
	for (const [y, rx] of hoops) add(loft([{ y, rx, rz: rx * 0.78 }, { y: y + 0.12, rx: rx * 0.9, rz: rx * 0.7 }], { sides: 12 }));
	add(loft([
		{ y: 1.06, rx: 0.2, rz: 0.155 },
		{ y: 1.16, rx: 0.215, rz: 0.165, keel: 0.03 },
		{ y: 1.36, rx: 0.265, rz: 0.19, keel: 0.045 },
		{ y: 1.5, rx: 0.255, rz: 0.17, keel: 0.02 },
		{ y: 1.6, rx: 0.15, rz: 0.12 },
	], { sides: 12 }));
	kit.add('wood', loft([{ y: 1.05, rx: 0.226, rz: 0.178 }, { y: 1.1, rx: 0.222, rz: 0.175 }], { sides: 12 }), { color: '#4a3322' });
	// The gorget is open: you can see that the neck is empty.
	add(loft([{ y: 1.55, rx: 0.15, rz: 0.13 }, { y: 1.64, rx: 0.105, rz: 0.1 }, { y: 1.69, rx: 0.115, rz: 0.11 }], { sides: 10 }));
}

function addShoulder(add: AddSteel, side: number) {
	const plates: [number, number, number][] = [[1.4, 0.13, 0.27], [1.46, 0.155, 0.27], [1.52, 0.15, 0.25]];
	for (const [y, radius, x] of plates) {
		add(loft([{ y: y - 0.04, rx: radius, rz: radius * 1.05, x: side * (x + 0.05) }, { y: y + 0.05, rx: radius * 0.92, rz: radius, x: side * (x + 0.02) }, { y: y + 0.11, rx: radius * 0.4, rz: radius * 0.5, x: side * (x - 0.02) }], { sides: 9 }));
	}
}

function addArm(add: AddSteel, side: number) {
	const elbow: Point = [side * 0.42, 1.14, 0.06];
	add(limb([[side * 0.33, 1.42, 0], elbow], [0.075, 0.07], { sides: 7, steps: 2 }));
	add(carve([[elbow[0] + side * 0.1, elbow[1], elbow[2] - 0.05], [elbow[0], elbow[1] + 0.09, elbow[2]], [elbow[0], elbow[1] - 0.09, elbow[2]], [elbow[0], elbow[1], elbow[2] - 0.12], [elbow[0] - side * 0.06, elbow[1], elbow[2] + 0.08], [elbow[0] + side * 0.03, elbow[1], elbow[2] + 0.09]]));
	add(limb([elbow, [side * 0.1, 1.09, 0.33]], [0.085, 0.055], { sides: 7, steps: 3 }));
	add(limb([[side * 0.17, 1.1, 0.27], [side * 0.11, 1.09, 0.32]], [0.085, 0.06], { sides: 7, steps: 1 }));
	for (let finger = 0; finger < 4; finger++) {
		const y = 1.115 - finger * 0.028 - (side > 0 ? 0 : 0.05);
		add(limb([[side * 0.075, y + 0.012, 0.32], [side * 0.03, y, 0.4], [-side * 0.03, y - 0.006, 0.385]], [0.02, 0.016], { sides: 5, steps: 4 }));
	}
}

function addHelm(kit: Kit, add: AddSteel) {
	kit.inside({ at: [0, 1.7, 0.02], turn: [0.17, 0.12, 0.03] }, () => {
		add(loft([
			{ y: -0.04, rx: 0.125, rz: 0.15, z: 0.01, keel: 0.035 },
			{ y: 0.08, rx: 0.13, rz: 0.155, z: 0.012, keel: 0.045 },
			{ y: 0.145, rx: 0.13, rz: 0.15, z: 0.008, keel: 0.04 },
		], { sides: 12 }));
		add(loft([
			{ y: 0.172, rx: 0.134, rz: 0.155, z: 0.004, keel: 0.03 },
			{ y: 0.24, rx: 0.125, rz: 0.145, keel: 0.015 },
			{ y: 0.32, rx: 0.085, rz: 0.105, z: -0.01 },
			{ y: 0.36, rx: 0.025, rz: 0.05, z: -0.015 },
		], { sides: 12 }));
		// The sight: a black gap, with something cold and faint behind it.
		kit.add('unlit', loft([{ y: 0.14, rx: 0.118, rz: 0.142 }, { y: 0.178, rx: 0.118, rz: 0.142 }], { sides: 12 }), { color: '#020404', vary: 0 });
		for (const side of [-1, 1]) kit.add('glow', block(0.026, 0.009, 0.01, { cut: 0.003 }), { at: [side * 0.047, 0.158, 0.149], turn: [0, side * 0.3, 0], color: new THREE.Color('#9fe0e2').multiplyScalar(1.5), vary: 0 });
		add(limb([[0, 0.2, 0.165], [0, 0.31, 0.11], [0, 0.385, -0.01], [0, 0.31, -0.13]], [0.013, 0.018, 0.018, 0.01], { sides: 4, steps: 7 }));
	});
}

function addSword(kit: Kit, add: AddSteel) {
	const z = 0.375;
	add(carve([[-0.035, 0.9, z], [0.035, 0.9, z], [0, 0.9, z + 0.011], [0, 0.9, z - 0.011], [-0.022, 0.1, z], [0.022, 0.1, z], [0, 0, z], [0, 0.1, z + 0.007], [0, 0.1, z - 0.007]]), { color: '#a7aeae' });
	add(limb([[-0.17, 0.885, z], [0, 0.915, z], [0.17, 0.885, z]], [0.018, 0.022, 0.018], { sides: 5, steps: 4 }));
	kit.add('wood', limb([[0, 0.91, z], [0, 1.17, z]], [0.019, 0.017], { sides: 6, steps: 2 }), { color: '#3a281c' });
	kit.add('brass', loft([{ y: 1.16, rx: 0.015 }, { y: 1.19, rx: 0.036, rz: 0.024 }, { y: 1.225, rx: 0.03, rz: 0.02 }, { y: 1.24, rx: 0.01 }], { sides: 8 }), { at: [0, 0, z], color: '#8a6b34' });
}

/** What is left of a cloak: torn strips behind the shoulders. */
function addCloak(kit: Kit, random: Random) {
	const strips = 9;
	const tears = Array.from({ length: strips + 1 }, () => random.between(0.12, 0.62));
	const rows = [0, 1, 2, 3, 4].map((level) =>
		Array.from({ length: strips + 1 }, (_, strip) => {
			const across = strip / strips - 0.5;
			const drop = level / 4;
			const wave = Math.sin(strip * 1.9) * 0.05 * drop;
			return new THREE.Vector3(-across * (0.56 + drop * 0.34), THREE.MathUtils.lerp(1.52, tears[strip], drop), -0.17 - drop * 0.13 - (0.25 - across * across) * 0.2 + wave);
		}).reverse(),
	);
	kit.add('cloth', skin(rows), { color: '#4c2b2a', vary: 0.14 });
}

function addMoss(kit: Kit, random: Random) {
	const seats: Point[] = [[0.3, 1.63, 0.0], [0.36, 1.58, 0.06], [-0.05, 1.71, 0.1], [0.24, 1.6, -0.06]];
	for (const [x, y, z] of seats) {
		kit.add('plant', block(0.13, 0.05, 0.11, { cut: 0.03, rough: 0.012, random }), { at: [x, y - 0.02, z], color: '#5b6a30', vary: 0.18 });
		for (let blade = 0; blade < 4; blade++) addBlade(kit, random, [x + random.around(0.04), y, z + random.around(0.04)], random.between(0.07, 0.15), 0.018, 0.7);
	}
}
