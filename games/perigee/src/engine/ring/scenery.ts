/** What floats beside the path on the Ring. Two pieces of scenery for each zone. */
import * as THREE from 'three';
import { TRACK } from '../../core/tuning.ts';
import { chippedBox, Kit, roughStone, scatter } from '../kit.ts';
import { createSceneryRandom, type SceneryKind } from '../world.ts';
import { materials } from './look.ts';

const LENGTH = TRACK.slotMeters.ring;

export function buildScenery(kind: SceneryKind): THREE.Object3D {
	const seed = Object.keys(landmarks).indexOf(kind) + 1;
	const random = createSceneryRandom(seed);
	const crowd = kind.startsWith('1') ? 0.55 : 1;
	return new THREE.Group().add(
		scatter(roughStone(2), materials.ice, random, { count: Math.round(90 * crowd), length: LENGTH, nearest: 5.8, farthest: 70, low: -1.6, high: 0.4, smallest: 0.2, largest: 5 }),
		scatter(roughStone(5), materials.ice, random, { count: Math.round(40 * crowd), length: LENGTH, nearest: 8, farthest: 80, low: 1, high: 15, smallest: 0.12, largest: 2.6 }),
		landmarks[kind](),
	);
}

const landmarks: Record<SceneryKind, () => THREE.Object3D> = {
	'0-0': () => iceArches([[-34, 0.1], [-88, -0.15]]),
	'0-1': () => placed(deadShip(), 31, 3, -70, [0.12, 0.5, 0.35]),
	'1-0': shipRibs,
	'1-1': () => new THREE.Group().add(placed(deadShip(), -29, 4, -40, [0.1, -0.5, -0.4]), placed(deadShip(), 34, 9, -96, [-0.2, 0.7, 0.9]), brokenGantry()),
	'2-0': iceSpires,
	'2-1': () => iceArches([[-26, -0.2], [-62, 0.15], [-104, 0]]),
};

function placed(object: THREE.Object3D, x: number, y: number, z: number, turn: readonly [number, number, number]) {
	object.position.set(x, y, z);
	object.rotation.set(...turn);
	return object;
}

/** The broken ribs of a freighter. The path goes right through them. */
function shipRibs() {
	const kit = new Kit(materials);
	[0, 9, 18, 27, 36, 45].forEach((back, index) => {
		const reach = [Math.PI, Math.PI * 0.82, Math.PI, Math.PI, Math.PI * 0.75, Math.PI * 0.6][index];
		const turn = [0, 0, index === 5 ? 1.2 : 0] as const;
		kit.add('hull', new THREE.TorusGeometry(8.6, 0.42, 5, 22, reach), { at: [0, -0.8, -36 - back], turn });
		kit.add('glowWarn', new THREE.TorusGeometry(8.1, 0.05, 4, 22, reach), { at: [0, -0.8, -35.8 - back], turn });
	});
	for (const angle of [0.5, 1.15, 2.2, 2.75]) {
		kit.add('hullDark', chippedBox(0.5, 0.3, 48, 0.1), { at: [Math.cos(angle) * 8.8, Math.sin(angle) * 8.8 - 0.8, -59], turn: [0, 0, angle] });
	}
	for (const [angle, z] of [[0.85, -50], [2.5, -64], [1.7, -76]]) {
		kit.add('hull', chippedBox(5, 0.2, 8, 0.05), { at: [Math.cos(angle) * 9, Math.sin(angle) * 9 - 0.8, z], turn: [0, 0, angle + Math.PI / 2] });
	}
	return kit.build();
}

/** A dead ship, half sunk into the ring. */
function deadShip() {
	const kit = new Kit(materials).add('hull', new THREE.CylinderGeometry(5, 6.5, 44, 9), { turn: [Math.PI / 2, 0, 0] });
	for (const z of [-18, -9, 0, 9, 18]) kit.add('hullDark', new THREE.CylinderGeometry(6.9, 6.9, 1.6, 9), { at: [0, 0, z], turn: [Math.PI / 2, 0, 0] });
	return kit
		.add('hull', chippedBox(5, 7, 11, 0.8), { at: [0, 7, 10] })
		.add('hullDark', chippedBox(24, 0.9, 9, 0.3), { at: [0, 1, 6], turn: [0, 0, 0.15] })
		.add('glowCool', chippedBox(5.1, 0.3, 6, 0.1), { at: [0, 8.6, 10] })
		.build();
}

function brokenGantry() {
	const kit = new Kit(materials);
	for (const side of [-1, 1]) kit.add('hull', chippedBox(1.1, 13, 1.1, 0.2), { at: [side * 7.4, 5, -70], turn: [0, 0, side * 0.06] });
	kit.add('hullDark', chippedBox(10, 1.2, 1.4, 0.2), { at: [-2.4, 11, -70], turn: [0, 0, 0.1] });
	kit.add('glowWarn', chippedBox(9, 0.12, 0.12, 0.03), { at: [-2.4, 10.3, -69.4], turn: [0, 0, 0.1] });
	return kit.build();
}

/** Bridges of old ice over the path. */
function iceArches(arches: readonly (readonly [z: number, lean: number])[]) {
	const kit = new Kit(materials);
	for (const [z, lean] of arches) {
		for (let step = 0; step <= 12; step++) {
			const angle = (step / 12) * Math.PI;
			const thick = 1.9 - Math.sin(angle) * 0.9;
			kit.add('ice', roughStone(step * 1.7 + z), { at: [Math.cos(angle) * 9.5, Math.sin(angle) * 9 - 1, z + Math.sin(angle) * lean * 14], turn: [step, step * 2, 0], size: [thick, thick * 1.2, thick * 1.1] });
		}
	}
	return kit.build();
}

/** Tall blades of ice that lean over the path. */
function iceSpires() {
	const kit = new Kit(materials);
	for (let index = 0; index < 11; index++) {
		const side = index % 2 ? 1 : -1;
		const tall = 9 + ((index * 7) % 10);
		kit.add(index % 3 ? 'ice' : 'crystal', new THREE.CylinderGeometry(0.1, 1.3 + (index % 3) * 0.5, tall, 5), {
			at: [side * (8.6 + ((index * 5) % 6)), tall * 0.36, -8 - index * 11],
			turn: [0.12, index, side * (0.28 + (index % 4) * 0.06)],
		});
	}
	return kit.build();
}
