/** What stands beside the bridge in the Temple. Two pieces of scenery for each zone. */
import * as THREE from 'three';
import { HALL_HEIGHT, TRACK } from '../../core/tuning.ts';
import { chippedBox, Kit, roughStone, scatter } from '../kit.ts';
import { createSceneryRandom, type SceneryKind } from '../world.ts';
import { materials } from './look.ts';

type TempleKit = Kit<keyof typeof materials>;

const SIDES = [-1, 1] as const;
const MIDDLE = HALL_HEIGHT / 2;
const PILLAR_AT = -12;
const STATUE_AT = -36;

export function buildScenery(kind: SceneryKind): THREE.Object3D {
	const random = createSceneryRandom(kind.charCodeAt(0) * 7 + kind.charCodeAt(2));
	const kit = new Kit(materials);
	pieces[kind](kit, random);
	// The stones stay small enough to never reach a path that crosses at a corner.
	const stones = scatter(roughStone(4), materials.stoneDark, random, {
		count: 26, length: TRACK.slotMeters.temple, nearest: 17, farthest: 120, low: -26, high: HALL_HEIGHT + 26, smallest: 0.6, largest: 6,
	});
	return kit.build().add(stones);
}

const pieces: Record<SceneryKind, (kit: TempleKit, random: () => number) => void> = {
	'0-0'(kit) {
		addPillars(kit);
		addArch(kit);
		for (const side of SIDES) addGiant(kit, side, side < 0);
	},
	'0-1'(kit) {
		addPillars(kit);
		for (const side of SIDES) addGiant(kit, side, side > 0);
	},
	'1-0'(kit, random) {
		addPillars(kit);
		addArch(kit);
		addVines(kit, random);
		for (const side of SIDES) addFloatingGarden(kit, random, side * 14, side * 2.5, STATUE_AT);
	},
	'1-1'(kit, random) {
		for (const side of SIDES) addFloatingGarden(kit, random, side * 12.5, 3 - side * 3, PILLAR_AT + side * 6);
		addVines(kit, random);
		addGiant(kit, 1, true);
	},
	'2-0'(kit) {
		addPillars(kit);
		addArch(kit);
		for (const side of SIDES) addMoltenFall(kit, side * 13, STATUE_AT);
	},
	'2-1'(kit) {
		addPillars(kit);
		for (const side of SIDES) addGreatWheel(kit, side);
	},
};

function addPillars(kit: TempleKit) {
	for (const side of SIDES) {
		const x = side * 8;
		kit.add('stone', chippedBox(1.9, 40, 1.9, 0.35), { at: [x, MIDDLE, PILLAR_AT] });
		for (const y of [-1.4, 4.4, HALL_HEIGHT - 4.4, HALL_HEIGHT + 1.4]) kit.add('stoneDark', chippedBox(2.5, 0.8, 2.5, 0.2), { at: [x, y, PILLAR_AT] });
		const inner = x - side * 0.97;
		for (const y of [1.6, MIDDLE, HALL_HEIGHT - 1.6]) {
			kit.add('glowGlyph', new THREE.BoxGeometry(0.06, 2.2, 0.12), { at: [inner, y, PILLAR_AT - 0.35] });
			kit.add('glowGlyph', new THREE.BoxGeometry(0.06, 1.3, 0.12), { at: [inner, y + 0.3, PILLAR_AT + 0.35] });
			kit.add('glowGlyph', new THREE.BoxGeometry(0.06, 0.12, 0.8), { at: [inner, y - 0.6, PILLAR_AT] });
		}
	}
}

/** One arch over the floor path and one under it, so both sides of the hall look finished. */
function addArch(kit: TempleKit) {
	for (const y of [HALL_HEIGHT + 3, -3]) {
		kit.add('stone', chippedBox(17.6, 1.6, 2.2, 0.35), { at: [0, y, PILLAR_AT] });
		kit.add('stoneDark', chippedBox(6, 1.1, 2.6, 0.3), { at: [0, y, PILLAR_AT] });
	}
}

/** A seated giant that watches the bridge. */
function addGiant(kit: TempleKit, side: number, isWhole: boolean) {
	const put = (material: 'stone' | 'stoneDark' | 'glowGlyph', [width, height, depth]: readonly [number, number, number], inward: number, y: number, along = 0) =>
		kit.add(material, chippedBox(width, height, depth, Math.min(0.22, width / 3)), { at: [side * (11.5 - inward), y, STATUE_AT + along], turn: [0, side * -0.28, 0] });
	put('stoneDark', [5, 14, 5.4], 0, -9.4);
	put('stone', [4.2, 2.2, 4.6], 0.2, -1.6);
	put('stone', [3.3, 4.8, 2.8], -0.3, 1.8);
	put('stoneDark', [4.7, 1.3, 3.1], -0.3, 4.2);
	for (const along of [-1.5, 1.5]) put('stone', [3.2, 0.95, 0.95], 1.6, 0.4, along);
	if (!isWhole) return;
	put('stone', [1.9, 2.3, 2], -0.1, 6);
	put('stoneDark', [2.3, 0.7, 2.5], -0.1, 7.3);
	put('glowGlyph', [0.12, 0.16, 1.3], 0.92, 6.25);
}

function addVines(kit: TempleKit, random: () => number) {
	for (let index = 0; index < 16; index++) {
		const side = index % 2 ? 1 : -1;
		const x = side * (6.4 + random() * 4);
		const z = -random() * TRACK.slotMeters.temple;
		const long = 3 + random() * 6;
		kit.add('leaf', new THREE.CylinderGeometry(0.04, 0.03, long, 4), { at: [x, HALL_HEIGHT + 3 - long / 2, z] });
		for (let leaf = 1; leaf < long; leaf += 0.9) {
			kit.add('leaf', new THREE.OctahedronGeometry(0.34), { at: [x, HALL_HEIGHT + 3 - leaf, z], turn: [leaf, leaf * 2, 0], size: [1, 0.4, 0.8] });
		}
		kit.add('glowGlyph', new THREE.OctahedronGeometry(0.17), { at: [x, HALL_HEIGHT + 2.9 - long, z] });
	}
}

/** A floating rock with a tree and a stone lantern on it. */
function addFloatingGarden(kit: TempleKit, random: () => number, x: number, y: number, z: number) {
	kit.add('stoneDark', new THREE.CylinderGeometry(4.2, 0.6, 6, 8), { at: [x, y - 3.2, z] });
	kit.add('leaf', new THREE.CylinderGeometry(4.5, 4.1, 0.6, 9), { at: [x, y, z] });
	kit.add('stoneDark', new THREE.CylinderGeometry(0.22, 0.45, 4.6, 6), { at: [x + 0.8, y + 2.3, z - 0.6], turn: [0, 0, -0.12] });
	for (let index = 0; index < 6; index++) {
		const size = 1.2 + random() * 1.1;
		kit.add('leaf', roughStone(index), { at: [x + 1 + (random() - 0.5) * 3.4, y + 4.4 + random() * 2, z - 0.6 + (random() - 0.5) * 3.4], size: [size, size * 0.75, size] });
	}
	kit.add('stone', chippedBox(0.8, 1.5, 0.8, 0.12), { at: [x - Math.sign(x) * 2.6, y + 1, z + 1.4] });
	kit.add('glowGlyph', chippedBox(0.55, 0.5, 0.86, 0.06), { at: [x - Math.sign(x) * 2.6, y + 1.25, z + 1.4] });
}

/** Molten metal that pours from a stone mouth. */
function addMoltenFall(kit: TempleKit, x: number, z: number) {
	kit.add('stone', chippedBox(6, 4, 5, 0.5), { at: [x, HALL_HEIGHT + 5, z] });
	kit.add('stoneDark', chippedBox(6.8, 1, 5.8, 0.3), { at: [x, HALL_HEIGHT + 3, z] });
	kit.add('glowMolten', new THREE.CylinderGeometry(1.1, 1.5, 44, 8), { at: [x, HALL_HEIGHT - 19, z] });
	for (const side of SIDES) kit.add('stoneDark', chippedBox(0.8, 30, 0.8, 0.15), { at: [x + side * 2.4, 4, z] });
	kit.add('stoneDark', new THREE.TorusGeometry(2.6, 0.5, 5, 12), { at: [x, 1, z], turn: [Math.PI / 2, 0, 0] });
}

/** A huge wheel of a machine that nobody runs anymore. */
function addGreatWheel(kit: TempleKit, side: number) {
	const x = side * 14;
	const turn = [0, Math.PI / 2, 0] as const;
	kit.add('blade', new THREE.TorusGeometry(6.2, 0.55, 5, 18), { at: [x, 6, STATUE_AT], turn });
	kit.add('glowMolten', new THREE.TorusGeometry(4.6, 0.18, 5, 18), { at: [x, 6, STATUE_AT], turn });
	kit.add('stoneDark', new THREE.CylinderGeometry(1.5, 1.5, 2, 9), { at: [x, 6, STATUE_AT], turn: [0, 0, Math.PI / 2] });
	for (let spoke = 0; spoke < 5; spoke++) kit.add('blade', chippedBox(0.6, 12, 0.6, 0.12), { at: [x, 6, STATUE_AT], turn: [(spoke / 5) * Math.PI, 0, 0] });
	for (let tooth = 0; tooth < 12; tooth++) {
		const angle = (tooth / 12) * Math.PI * 2;
		kit.add('blade', chippedBox(1.1, 1.2, 1.1, 0.15), { at: [x, 6 + Math.sin(angle) * 7, STATUE_AT + Math.cos(angle) * 7], turn: [-angle, 0, 0] });
	}
	kit.add('stoneDark', chippedBox(3, 20, 3, 0.4), { at: [x + side * 2.4, -4, STATUE_AT] });
}
