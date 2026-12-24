/** The ruin as a box of pieces. Each piece is carved once and placed many times. */
import * as THREE from 'three';
import { createKit, type Kit } from '../sculpt/kit.ts';
import { createRandom, type Random } from '../sculpt/random.ts';
import { block, limb, loft, pointedArc, skin, type Point } from '../sculpt/shapes.ts';
import { layFloor, layWall, raiseColumn, raiseVault, scatterRubble, type Opening } from './masonry.ts';
import type { Materials } from './materials.ts';
import { addBlade, growRoot, hangIvy, plantFern } from './plants.ts';
import { carveStatue } from './statue.ts';

export const HALF = 4;
/** From the middle of one room to the middle of the next. */
export const PITCH = 11;
export const HOLE = { x: 1.7, z: -0.6, radius: 1.35 };
const SPRING = 2.6;
const RISE = 4.2;
const CRYPT_HEIGHT = 3.55;
const PASSAGE = { halfWidth: 1.55, height: 3.1 };

type Shell = 'hall' | 'crypt';
const TOPS: Record<Shell, (across: number) => number> = {
	hall: (across) => SPRING + pointedArc(across, HALF, RISE),
	crypt: () => CRYPT_HEIGHT,
};
const ARCHES: Record<Shell, Opening> = {
	hall: { halfWidth: 1.25, spring: 2.05, rise: 1.75 },
	crypt: { halfWidth: 1.2, spring: 1.75, rise: 1.3 },
};
const NICHE: Opening = { halfWidth: 1.2, spring: 2.2, rise: 1.6 };
const HOME_DOOR: Opening = { halfWidth: 0.95, spring: 1.75, rise: 1.25 };

/** Walls stand on the north side of a room: at z = -HALF, facing +z. */
const BUILDERS = {
	hall: (kit, random) => buildHall(kit, random, false),
	hallOpen: (kit, random) => buildHall(kit, random, true),
	crypt: buildCrypt,
	passage: buildPassage,
	hallSolid: (kit, random) => solidWall(kit, random, 'hall'),
	hallSolid2: (kit, random) => solidWall(kit, random, 'hall'),
	cryptSolid: (kit, random) => solidWall(kit, random, 'crypt'),
	cryptSolid2: (kit, random) => solidWall(kit, random, 'crypt'),
	hallArch: (kit, random) => {
		layWall(kit, { halfWidth: HALF, top: TOPS.hall, opening: ARCHES.hall, random });
		for (const side of [-1, 1]) hangBanner(kit, random, side * 2.45);
	},
	cryptArch: (kit, random) => layWall(kit, { halfWidth: HALF, top: TOPS.crypt, opening: ARCHES.crypt, random }),
	hallSecret: (kit, random) => secretWall(kit, random, 'hall'),
	cryptSecret: (kit, random) => secretWall(kit, random, 'crypt'),
	shrine: buildShrine,
	home: buildHomeDoor,
	roots: buildRootWall,
	chest: buildChest,
	chestLid: buildChestLid,
} satisfies Record<string, (kit: Kit, random: Random) => void>;

export type PieceName = keyof typeof BUILDERS;
export type Pieces = (name: PieceName) => THREE.Group;

/** Carves a piece the first time it is needed. After that it hands out copies that share the shape. */
export function createPieces(materials: Materials): Pieces {
	const carved = new Map<PieceName, THREE.Group>();
	const names = Object.keys(BUILDERS);
	return (name) => {
		let piece = carved.get(name);
		if (!piece) {
			const seed = 40 + names.indexOf(name) * 13;
			const kit = createKit(materials, seed);
			BUILDERS[name](kit, createRandom(seed));
			piece = kit.finish();
			carved.set(name, piece);
		}
		return piece.clone();
	};
}

// --- Rooms ------------------------------------------------------------------------

function buildHall(kit: Kit, random: Random, isOpen: boolean) {
	const isUnderHole = (x: number, z: number) => isOpen && Math.hypot(x - HOLE.x - 0.4, z - HOLE.z) < 1.15;
	layFloor(kit, { halfWidth: HALF, from: -HALF, to: HALF, random, isBare: (x, z) => isUnderHole(x, z) && random.chance(0.75) });
	raiseVault(kit, {
		halfWidth: HALF, spring: SPRING, rise: RISE, random,
		isOpen: (x, z) => isOpen && Math.hypot(x - HOLE.x, z - HOLE.z) < HOLE.radius + Math.sin(x * 5 + z * 3) * 0.25,
	});
	for (const x of [-1, 1]) for (const z of [-1, 1]) raiseColumn(kit, x * (HALF - 0.22), z * (HALF - 0.22), SPRING);
	if (isOpen) growUnderHole(kit, random);
	else scatterRubble(kit, random, 9, () => cornerSpot(random));
}

/** Loose stones lie near the corners, out of the way. */
const cornerSpot = (random: Random): Point => [random.pick([-1, 1]) * random.between(2.1, 3.5), 0.05, random.pick([-1, 1]) * random.between(2.1, 3.5)];

function growUnderHole(kit: Kit, random: Random) {
	const spot = (reach: number): Point => [HOLE.x + 0.5 + random.around(reach), 0.02, HOLE.z + random.around(reach)];
	scatterRubble(kit, random, 20, () => spot(1.15));
	for (let fern = 0; fern < 7; fern++) plantFern(kit, random, spot(1.0), random.between(0.25, 0.5));
	for (let blade = 0; blade < 120; blade++) addBlade(kit, random, spot(1.15), random.between(0.08, 0.26), 0.022, random.between(0.3, 0.9));
	for (let strand = 0; strand < 12; strand++) {
		const angle = random.between(0, Math.PI * 2);
		const [x, z] = [HOLE.x + Math.cos(angle) * HOLE.radius, HOLE.z + Math.sin(angle) * HOLE.radius];
		hangIvy(kit, random, [x, SPRING + Math.max(pointedArc(x, HALF, RISE), pointedArc(z, HALF, RISE)), z], random.between(0.7, 2.3));
	}
	kit.add('unlit', new THREE.CircleGeometry(4, 12), { at: [HOLE.x, 9, HOLE.z], turn: [Math.PI / 2, 0, 0], color: '#86adb0', vary: 0.05 });
}

/** Low and close: four pillars, flat stone overhead, urns in the corners. */
function buildCrypt(kit: Kit, random: Random) {
	layFloor(kit, { halfWidth: HALF, from: -HALF, to: HALF, random });
	const cells = 8;
	const place = (index: number) => (index / cells - 0.5) * 2 * HALF;
	const rows = Array.from({ length: cells + 1 }, (_, row) =>
		Array.from({ length: cells + 1 }, (_, column) => new THREE.Vector3(place(column), CRYPT_HEIGHT + 0.12 + random.around(0.06), place(row))));
	kit.add('vault', skin(rows), { color: '#56564f', vary: 0.14 });
	for (const spot of [-2.75, 2.75]) {
		for (const turn of [0, Math.PI / 2]) {
			for (const [from, length] of [[-HALF, 1.25], [-2.75, 2.75], [0, 2.75], [2.75, 1.25]]) {
				kit.inside({ turn: [0, turn, 0] }, () => kit.add('stone', block(length - 0.02, 0.34, 0.42, { cut: 0.05, rough: 0.015, random }), { at: [from + length / 2, CRYPT_HEIGHT - 0.07, spot], color: '#6b6e6c', vary: 0.1 }));
			}
		}
	}
	for (const x of [-1, 1]) for (const z of [-1, 1]) {
		kit.inside({ at: [x * 2.75, 0, z * 2.75], size: [0.95, 1, 0.95] }, () => raiseColumn(kit, 0, 0, CRYPT_HEIGHT - 0.3));
		const urns = 1 + Math.floor(random.between(0, 2.9));
		for (let urn = 0; urn < urns; urn++) {
			const size = random.between(1.6, 2.6);
			kit.add('stone', loft([{ y: 0, rx: 0.055 }, { y: 0.07, rx: 0.095 }, { y: 0.15, rx: 0.088 }, { y: 0.2, rx: 0.05 }, { y: 0.225, rx: 0.062 }], { sides: 9 }), {
				at: [x * random.between(3.2, 3.65), 0, z * random.between(3.1, 3.65)], size, color: random.pick(['#6e5c4c', '#5f6058', '#66483b']), vary: 0.1,
			});
		}
	}
	scatterRubble(kit, random, 8, () => cornerSpot(random));
}

/** Joins two rooms. It runs along z, with its middle at the origin. */
function buildPassage(kit: Kit, random: Random) {
	const halfLength = PITCH / 2 - HALF + 0.05;
	for (const side of [-1, 1]) {
		kit.inside({ at: [side * PASSAGE.halfWidth, 0, 0], turn: [0, (-side * Math.PI) / 2, 0] }, () =>
			layWall(kit, { halfWidth: halfLength, top: () => PASSAGE.height, random }));
	}
	layFloor(kit, { halfWidth: PASSAGE.halfWidth, from: -halfLength, to: halfLength, random });
	kit.add('vault', new THREE.PlaneGeometry(PASSAGE.halfWidth * 2.4, halfLength * 2 + 0.6), { at: [0, PASSAGE.height + 0.72, 0], turn: [Math.PI / 2, 0, 0], color: '#33332e' });
	for (const z of [-0.75, 0.75]) {
		const rib = [-1, -0.8, -0.4, 0, 0.4, 0.8, 1].map((step): Point => [step * PASSAGE.halfWidth, 1.9 + pointedArc(step * PASSAGE.halfWidth, PASSAGE.halfWidth, 1.75), z]);
		kit.add('stone', limb(rib, [0.15], { sides: 6, steps: 14 }), { color: '#7d7f7a' });
	}
	scatterRubble(kit, random, 6, () => [random.pick([-1, 1]) * random.between(1.05, 1.45), 0.05, random.around(1.2)]);
}

// --- Walls ------------------------------------------------------------------------

function solidWall(kit: Kit, random: Random, shell: Shell) {
	layWall(kit, { halfWidth: HALF, top: TOPS[shell], missing: 0.03, random });
	scatterRubble(kit, random, 5, () => [random.around(2.4), 0.06, random.between(0.25, 0.7)]);
	for (let fern = 0; fern < 2; fern++) plantFern(kit, random, [random.around(2.6), 0, random.between(0.2, 0.45)], random.between(0.25, 0.45));
}

/** Looks solid, but pale lines show where an arch was closed. */
function secretWall(kit: Kit, random: Random, shell: Shell) {
	layWall(kit, { halfWidth: HALF, top: TOPS[shell], missing: 0, random });
	const { halfWidth, spring, rise } = ARCHES[shell];
	const outline = [-1, -0.86, -0.5, 0, 0.5, 0.86, 1].map((step): Point => [step * halfWidth, spring + pointedArc(step * halfWidth, halfWidth, rise), 0.07]);
	kit.add('glow', limb([[-halfWidth, 0.02, 0.07], ...outline, [halfWidth, 0.02, 0.07]], [0.011], { sides: 4, steps: 40 }), { color: '#2f5a5c', vary: 0.5 });
}

function buildShrine(kit: Kit, random: Random) {
	layWall(kit, { halfWidth: HALF, top: TOPS.hall, opening: NICHE, random });
	kit.inside({ at: [0, 0, -1.05] }, () => layWall(kit, { halfWidth: 1.5, top: () => 4.1, missing: 0, random }));
	for (const side of [-1, 1]) kit.inside({ at: [side * 1.24, 0, -0.66], turn: [0, (-side * Math.PI) / 2, 0] }, () => layWall(kit, { halfWidth: 0.45, top: () => 4.1, random }));
	kit.inside({ at: [0, 0, -0.18], size: 1.18 }, () => carveStatue(kit, random));
	for (const [x, height, z] of SHRINE_CANDLES) kit.add('skin', loft([{ y: 0, rx: 0.045 }, { y: 0.015, rx: 0.032 }, { y: height, rx: 0.028 }], { sides: 7 }), { at: [x, 0.01, z], color: '#b3a586' });
}

/** Each candle: across, height, forward. The first one always burns. */
export const SHRINE_CANDLES: readonly Point[] = [[0.74, 0.62, 0.98], [-0.72, 0.16, 1.0], [-0.86, 0.09, 0.85], [0.92, 0.12, 0.9], [-0.6, 0.07, 1.16], [0.62, 0.1, 1.2]];

function buildHomeDoor(kit: Kit, random: Random) {
	layWall(kit, { halfWidth: HALF, top: TOPS.hall, opening: HOME_DOOR, random });
	const planks = 7;
	for (let plank = 0; plank < planks; plank++) {
		const width = (HOME_DOOR.halfWidth * 2) / planks;
		const x = -HOME_DOOR.halfWidth + width * (plank + 0.5);
		const height = HOME_DOOR.spring + pointedArc(x, HOME_DOOR.halfWidth, HOME_DOOR.rise);
		kit.add('wood', block(width - 0.012, height, 0.09, { cut: 0.012, rough: 0.005, random }), { at: [x, height / 2, -0.25 + random.around(0.008)], color: random.pick(['#574b3f', '#625445', '#4d4339']), vary: 0.12 });
	}
	for (const y of [0.45, 1.65]) {
		kit.add('iron', block(1.72, 0.085, 0.03, { cut: 0.012 }), { at: [-0.04, y, -0.185], color: '#57544f' });
		for (let nail = 0; nail < 6; nail++) kit.add('iron', loft([{ y: 0, rx: 0.026 }, { y: 0.022, rx: 0.012 }], { sides: 6 }), { at: [-0.78 + nail * 0.3, y, -0.17], turn: [Math.PI / 2, 0, 0], color: '#6d6962' });
	}
	const ring = Array.from({ length: 13 }, (_, step): Point => [Math.sin((step / 12) * Math.PI * 2) * 0.085, Math.cos((step / 12) * Math.PI * 2) * 0.085, 0]);
	kit.add('iron', limb(ring, [0.013], { sides: 5, steps: 16 }), { at: [0.62, 1.02, -0.17], color: '#77726a' });
	for (let step = 0; step < 2; step++) kit.add('stone', block(2.5 - step * 0.3, 0.13, 0.42, { cut: 0.03, rough: 0.012, random }), { at: [0, 0.06 + step * 0.12, 0.52 - step * 0.34], color: '#7b7b76' });
}

function buildRootWall(kit: Kit, random: Random) {
	layWall(kit, { halfWidth: HALF, top: TOPS.hall, missing: 0.1, random });
	const roots: [Point[], number][] = [
		[[[0.5, 6.5, -0.1], [0.3, 5.2, 0.05], [0.4, 4.1, 0.14], [0.75, 3.1, 0.2], [0.35, 1.8, 0.2], [0.6, 0.7, 0.4], [1.3, 0.02, 1.0]], 0.2],
		[[[-0.1, 6.5, -0.1], [-0.35, 5.1, 0.05], [-0.25, 4.0, 0.15], [0.05, 2.9, 0.2], [-0.5, 1.7, 0.22], [-0.7, 0.6, 0.5], [-1.5, 0.0, 1.3]], 0.17],
		[[[0.2, 6.5, -0.1], [0.1, 5.3, 0.1], [0.05, 4.4, 0.18], [0.3, 3.4, 0.3], [0.1, 2.1, 0.34], [0.05, 0.9, 0.5], [0.15, 0.0, 1.3]], 0.13],
		[[[-1.6, 4.6, -0.15], [-1.75, 3.5, 0.12], [-1.4, 2.6, 0.16], [-1.8, 1.5, 0.18], [-2.1, 0.3, 0.3]], 0.09],
		[[[1.9, 4.5, -0.15], [1.75, 3.4, 0.12], [2.15, 2.3, 0.15], [1.95, 1.2, 0.16], [2.4, 0.1, 0.4]], 0.08],
	];
	for (const [points, thickness] of roots) growRoot(kit, random, points, thickness);
	scatterRubble(kit, random, 20, () => [random.around(2.8), 0.07, random.between(0.3, 1.3)]);
	for (let fern = 0; fern < 6; fern++) plantFern(kit, random, [random.around(3), 0, random.between(0.25, 0.9)], random.between(0.35, 0.65));
	for (let strand = 0; strand < 8; strand++) hangIvy(kit, random, [random.around(2.6), random.between(3.4, 4.9), 0.12], random.between(0.6, 1.7));
}

/** A long cloth that lost its color and its lower half. */
function hangBanner(kit: Kit, random: Random, x: number) {
	const columns = 14;
	const length = random.between(1.9, 2.4);
	const tears = Array.from({ length: columns + 1 }, () => random.between(0, 0.9));
	const rows = [0, 1, 2, 3, 4, 5].map((level) =>
		Array.from({ length: columns + 1 }, (_, column) => {
			const drop = 1 - level / 5;
			return new THREE.Vector3((column / columns - 0.5) * 0.92, -length * drop + tears[column] * drop ** 5, 0.14 + Math.sin(column * 1.7) * 0.045 * (0.3 + drop));
		}),
	);
	const fade = (color: THREE.Color, middle: THREE.Vector3) => color.multiplyScalar(THREE.MathUtils.clamp((middle.y - 0.9) / 2.4, 0.45, 1));
	kit.add('cloth', skin(rows), { at: [x, 3.7, 0.02], color: '#5f3a38', vary: 0.13, paint: fade });
	kit.add('iron', limb([[x - 0.56, 3.7, 0.14], [x + 0.56, 3.7, 0.14]], [0.022], { sides: 5, steps: 1 }), { color: '#4d4a45' });
	// The sign on the cloth: a flame under an arch.
	const sign: Point[][] = [[[-0.16, -0.95, 0], [-0.16, -0.62, 0], [0, -0.42, 0], [0.16, -0.62, 0], [0.16, -0.95, 0]], [[0, -0.86, 0], [-0.055, -0.76, 0], [0, -0.64, 0], [0.055, -0.76, 0], [0, -0.86, 0]]];
	for (const line of sign) kit.add('cloth', limb(line, [0.014], { sides: 4, steps: 14 }), { at: [x, 3.7, 0.23], color: '#b39a62' });
}

// --- The chest: the box, and a lid that opens --------------------------------------

const CHEST_WOOD = { color: '#4d4031', vary: 0.13 };
/** Where the lid turns, seen from the box. */
export const CHEST_HINGE: Point = [0, 0.4, -0.25];

function buildChest(kit: Kit, random: Random) {
	kit.add('wood', block(0.86, 0.36, 0.5, { cut: 0.02, rough: 0.006, random }), { at: [0, 0.2, 0], ...CHEST_WOOD });
	kit.add('unlit', block(0.78, 0.02, 0.42, { cut: 0.004 }), { at: [0, 0.385, 0], color: '#0b0806', vary: 0 });
	for (const x of [-0.3, 0.3]) kit.add('iron', limb([[x, 0.03, 0.258], [x, 0.39, 0.258]], [0.022], { sides: 4, steps: 1 }), { color: '#625d54' });
}

function buildChestLid(kit: Kit) {
	const arc = Array.from({ length: 7 }, (_, step) => (step / 6) * Math.PI);
	const rows = [0.43, -0.43].map((x) => arc.map((angle) => new THREE.Vector3(x, Math.sin(angle) * 0.17, 0.25 + Math.cos(angle) * 0.25)));
	kit.add('cloth', skin(rows, { capped: true }), CHEST_WOOD);
	for (const x of [-0.3, 0.3]) kit.add('iron', limb(arc.map((angle): Point => [x, Math.sin(angle) * 0.18, 0.25 + Math.cos(angle) * 0.26]), [0.022], { sides: 4, steps: 12 }), { color: '#625d54' });
	kit.add('brass', block(0.12, 0.14, 0.03, { cut: 0.015 }), { at: [0, -0.02, 0.515], color: '#a5803f' });
	kit.add('unlit', block(0.018, 0.045, 0.01, { cut: 0.004 }), { at: [0, -0.03, 0.533], color: '#080604' });
}
