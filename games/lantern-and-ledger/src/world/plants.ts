/** What grows back when nobody lives there: roots, ivy, ferns and grass. */
import * as THREE from 'three';
import type { Kit } from '../sculpt/kit.ts';
import type { Random } from '../sculpt/random.ts';
import { limb, skin, type Point } from '../sculpt/shapes.ts';

const LEAVES = ['#6d7f4a', '#7d8c54', '#5f7446', '#8a935c'] as const;
const BARK = ['#6b5843', '#5b4a39', '#78644b'] as const;

/** One leaf blade that bends over with its own weight. */
export function addBlade(kit: Kit, random: Random, at: Point, length: number, width: number, lean = 0.6) {
	const steps = 4;
	const rows = Array.from({ length: steps + 1 }, (_, step) => {
		const place = step / steps;
		const half = width * Math.sin(Math.PI * Math.min(0.96, place * 0.75 + 0.22)) * 0.5;
		const forward = Math.sin(place * lean * 2) * length * 0.6;
		const height = place * length * (1 - place * lean * 0.55);
		return [new THREE.Vector3(-half, height, forward), new THREE.Vector3(0, height - half * 0.35, forward), new THREE.Vector3(half, height, forward)];
	});
	kit.add('plant', skin(rows), { at, turn: [0, random.between(0, Math.PI * 2), 0], color: random.pick(LEAVES), vary: 0.12 });
}

export function plantFern(kit: Kit, random: Random, at: Point, size: number) {
	const fronds = 15;
	for (let frond = 0; frond < fronds; frond++) addBlade(kit, random, at, size * random.between(0.75, 1.15), size * 0.1, random.between(0.55, 1.05));
}

/** A strand that hangs down, with small leaves on both sides. */
export function hangIvy(kit: Kit, random: Random, from: Point, length: number) {
	const strand = Array.from({ length: 5 }, (_, step): Point => [from[0] + random.around(0.09) * step, from[1] - (step / 4) * length, from[2] + random.around(0.09) * step]);
	kit.add('plant', limb(strand, [0.014, 0.006], { sides: 3, steps: 6 }), { color: BARK[1] });
	const leaves = Math.round(length * 9);
	for (let leaf = 0; leaf < leaves; leaf++) {
		const place = leaf / leaves;
		const knot = strand[Math.min(4, Math.round(place * 4))];
		const size = random.between(0.05, 0.1);
		const shape = skin([
			[new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0, 0)],
			[new THREE.Vector3(-size * 0.55, -size * 0.7, 0.02), new THREE.Vector3(size * 0.55, -size * 0.7, 0.02)],
			[new THREE.Vector3(0, -size * 1.5, 0), new THREE.Vector3(0, -size * 1.5, 0)],
		]);
		kit.add('plant', shape, {
			at: [knot[0] + random.around(0.05), from[1] - place * length, knot[2] + random.around(0.05)], turn: [random.around(0.5), random.around(3), random.around(0.9)], color: random.pick(LEAVES), vary: 0.15,
		});
	}
}

/** A root and its smaller side roots. */
export function growRoot(kit: Kit, random: Random, points: Point[], thickness: number) {
	const color = random.pick(BARK);
	kit.add('wood', limb(points, [thickness, thickness * 0.8, thickness * 0.55, thickness * 0.2], { sides: 6, steps: points.length * 4 }), { color, vary: 0.16 });
	if (thickness < 0.05) return;
	for (let start = 1; start < points.length - 1; start++) {
		const [x, y, z] = points[start];
		const side = random.chance(0.5) ? 1 : -1;
		const reach = random.between(0.4, 0.9);
		const twig: Point[] = [[x, y, z], [x + side * reach * 0.5, y - reach * 0.35, z + 0.05], [x + side * reach * 0.75, y - reach, z + random.around(0.06)]];
		growRoot(kit, random, twig, thickness * 0.42);
	}
}
