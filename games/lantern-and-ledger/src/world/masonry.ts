/** Old stonework: walls laid stone by stone, pointed arches, floors and vaults. */
import * as THREE from 'three';
import type { Kit, Paint } from '../sculpt/kit.ts';
import { patches, type Random } from '../sculpt/random.ts';
import { block, carve, limb, loft, pointedArc, pointedCircle, skin, type Point } from '../sculpt/shapes.ts';

const STONES = ['#7f8281', '#72777a', '#898a84', '#6a7274', '#7b7b76', '#646c6c'] as const;
const MORTAR = '#23272a';
const MOSS = new THREE.Color('#4d5b2c');
const DAMP = new THREE.Color('#3d463f');
const STONE_DEPTH = 0.42;

/** Moss on the ledges, damp near the ground. */
export const weather: Paint = (color, middle, normal) => {
	const growth = patches(middle.x, middle.y, middle.z);
	const lowness = Math.max(0, 1 - middle.y / 2.2);
	color.lerp(DAMP, lowness * 0.45 * growth);
	if (normal.y > 0.35 && growth > 0.52) color.lerp(MOSS, Math.min(1, (growth - 0.52) * 5) * 0.85);
};

/** Slabs get their moss as a whole, not by face, so one slab never has two colors. */
function slabColor(random: Random, x: number, z: number): THREE.Color {
	const growth = patches(x, 0, z, 0.8);
	return new THREE.Color(random.pick(STONES)).lerp(DAMP, 0.35 * growth).lerp(MOSS, Math.max(0, growth - 0.55) * 0.9);
}

export interface Opening {
	halfWidth: number;
	/** Where the arch starts to curve. */
	spring: number;
	rise: number;
}

interface WallOptions {
	halfWidth: number;
	/** The height of the wall, at a distance from its middle. */
	top: (across: number) => number;
	opening?: Opening;
	/** How many stones fell out. */
	missing?: number;
	random: Random;
}

/** A wall in the local plane z = 0. It faces +z. */
export function layWall(kit: Kit, { halfWidth, top, opening, missing = 0.015, random }: WallOptions) {
	const highest = Math.max(...Array.from({ length: 21 }, (_, step) => top((step / 10 - 1) * halfWidth)));
	let height = -0.05;
	while (height < highest) {
		const course = random.between(0.42, 0.78);
		const middle = height + course / 2;
		const gap = opening ? openingHalfWidth(opening, middle) : 0;
		const spans = gap ? [[-halfWidth, -gap], [gap, halfWidth]] : [[-halfWidth, halfWidth]];
		for (const [from, to] of spans) layCourse(kit, { from, to, middle, course, top, missing, random });
		height += course;
	}
	layMortar(kit, halfWidth, top, opening);
	if (opening) layArch(kit, opening, random);
}

interface Course {
	from: number;
	to: number;
	middle: number;
	course: number;
	top: (across: number) => number;
	missing: number;
	random: Random;
}

function layCourse(kit: Kit, { from, to, middle, course, top, missing, random }: Course) {
	let left = from;
	while (left < to - 0.02) {
		let width = random.between(0.6, 1.75);
		if (to - left - width < 0.45) width = to - left;
		const across = left + width / 2;
		left += width;
		const isHidden = middle > top(across) + 0.25;
		if (isHidden || random.chance(missing)) continue;
		kit.add('stone', block(width - 0.025, course - 0.025, STONE_DEPTH, { cut: random.between(0.025, 0.05), rough: 0.02, random }), {
			at: [across, middle, -STONE_DEPTH / 2 + random.around(0.05)],
			turn: [random.around(0.012), random.around(0.02), random.around(0.012)],
			color: random.pick(STONES),
			vary: 0.07,
			paint: weather,
		});
	}
}

/** The dark behind the joints. It leaves the opening free. */
function layMortar(kit: Kit, halfWidth: number, top: (across: number) => number, opening?: Opening) {
	const columns = 32;
	const rows = [0, 1].map((level) =>
		Array.from({ length: columns + 1 }, (_, column) => {
			const across = (column / columns - 0.5) * 2 * halfWidth;
			const isOpen = opening && Math.abs(across) < opening.halfWidth;
			const bottom = isOpen ? opening.spring + pointedArc(across, opening.halfWidth, opening.rise) : 0;
			return new THREE.Vector3(across, level ? Math.max(bottom, top(across)) : bottom, -0.13);
		}),
	);
	kit.add('stone', skin(rows), { color: MORTAR, vary: 0 });
}

function openingHalfWidth({ halfWidth, spring, rise }: Opening, height: number): number {
	if (height <= spring) return halfWidth + 0.06;
	if (height >= spring + rise + 0.2) return 0;
	const { radius, middle } = pointedCircle(halfWidth, rise);
	return Math.max(0.12, Math.sqrt(Math.max(0, (radius + 0.14) ** 2 - (height - spring) ** 2)) - middle);
}

/** The cut stones round an opening. They stand a little proud of the wall. */
function layArch(kit: Kit, { halfWidth, spring, rise }: Opening, random: Random) {
	const { radius, middle } = pointedCircle(halfWidth, rise);
	const lastAngle = Math.acos(middle / radius);
	const count = 7;
	const finish = () => ({ color: random.pick(STONES), vary: 0.1, paint: weather });
	for (const side of [-1, 1]) {
		for (let stone = 0; stone < count; stone++) {
			const angles = [stone + 0.03, stone + 0.97].map((edge) => (edge / count) * lastAngle);
			const thick = 0.34 + random.around(0.03);
			const corners = angles.flatMap((angle) =>
				[radius, radius + thick].flatMap((reach) =>
					[-0.45, 0.1].map((depth): Point => [
						side * (reach * Math.cos(angle) - middle) + random.around(0.01), spring + reach * Math.sin(angle) + random.around(0.01), depth + random.around(0.015),
					]),
				),
			);
			kit.add('stone', carve(corners), finish());
		}
		for (let height = 0; height < spring - 0.05; ) {
			const tall = Math.min(random.between(0.36, 0.52), spring - height);
			kit.add('stone', block(0.36, tall - 0.02, 0.55, { cut: 0.035, rough: 0.01, random }), {
				at: [side * (halfWidth + 0.18), height + tall / 2, -0.17 + random.around(0.015)], ...finish(),
			});
			height += tall;
		}
	}
	kit.add('stone', carve([[-0.17, spring + rise + 0.42, -0.4], [0.17, spring + rise + 0.42, -0.4], [-0.2, spring + rise + 0.42, 0.17], [0.2, spring + rise + 0.42, 0.17], [-0.07, spring + rise - 0.1, 0.15], [0.07, spring + rise - 0.1, 0.15], [0, spring + rise - 0.1, -0.4]]), finish());
}

interface FloorOptions {
	halfWidth: number;
	from: number;
	to: number;
	random: Random;
	/** Places with no slab, for grass and rubble. */
	isBare?: (x: number, z: number) => boolean;
}

export function layFloor(kit: Kit, { halfWidth, from, to, random, isBare }: FloorOptions) {
	kit.add('stone', new THREE.PlaneGeometry(halfWidth * 2, Math.abs(to - from)), {
		at: [0, -0.07, (from + to) / 2], turn: [-Math.PI / 2, 0, 0], color: '#2a2620', vary: 0,
	});
	for (let z = Math.min(from, to); z < Math.max(from, to); ) {
		const depth = random.between(0.7, 1.05);
		for (let x = -halfWidth; x < halfWidth; ) {
			const width = Math.min(random.between(0.7, 1.4), halfWidth - x + 0.1);
			const [middleX, middleZ] = [x + width / 2, z + depth / 2];
			if (!isBare?.(middleX, middleZ)) {
				kit.add('stone', block(width - 0.035, 0.2, depth - 0.035, { cut: 0.035, rough: 0.007, random }), {
					at: [middleX, -0.1 + random.around(0.018), middleZ],
					turn: [random.around(0.014), random.around(0.012), random.around(0.014)],
					color: slabColor(random, middleX, middleZ),
					vary: 0.03,
				});
			}
			x += width;
		}
		z += depth;
	}
}

/** A corner column: a base, a bundled shaft and a leafy capital. */
export function raiseColumn(kit: Kit, x: number, z: number, height: number) {
	const finish = { color: STONES[2], vary: 0.09, paint: weather };
	kit.inside({ at: [x, 0, z] }, () => {
		kit.add('stone', loft([{ y: 0, rx: 0.5 }, { y: 0.22, rx: 0.5 }, { y: 0.3, rx: 0.4 }, { y: 0.4, rx: 0.42 }, { y: 0.5, rx: 0.31 }], { sides: 8, twist: Math.PI / 8 }), finish);
		kit.add('stone', loft([{ y: 0.48, rx: 0.29, fold: 0.1 }, { y: height * 0.5, rx: 0.27, fold: 0.1 }, { y: height - 0.4, rx: 0.28, fold: 0.1 }], { sides: 16, folds: 4 }), finish);
		kit.add('stone', loft([{ y: height - 0.42, rx: 0.3 }, { y: height - 0.34, rx: 0.36 }, { y: height - 0.3, rx: 0.3 }, { y: height - 0.05, rx: 0.46, fold: 0.08 }, { y: height + 0.1, rx: 0.52 }], { sides: 8, folds: 4 }), finish);
	});
}

interface VaultOptions {
	halfWidth: number;
	spring: number;
	rise: number;
	random: Random;
	isOpen: (x: number, z: number) => boolean;
}

/** Two pointed tunnels that cross, with stone ribs along the lines where they meet. */
export function raiseVault(kit: Kit, { halfWidth, spring, rise, random, isOpen }: VaultOptions) {
	const cells = 16;
	const place = (index: number) => (index / cells - 0.5) * 2 * halfWidth;
	const rows = Array.from({ length: cells + 1 }, (_, row) =>
		Array.from({ length: cells + 1 }, (_, column) => {
			const [x, z] = [place(column), place(row)];
			const lift = Math.max(pointedArc(x, halfWidth, rise), pointedArc(z, halfWidth, rise));
			return new THREE.Vector3(x + random.around(0.05), spring + lift + random.around(0.05), z + random.around(0.05));
		}),
	);
	const keep = (row: number, column: number) => !isOpen(place(column + 0.5), place(row + 0.5));
	kit.add('vault', skin(rows, { keep }), { color: '#5d5b52', vary: 0.18 });

	for (const direction of [-1, 1]) {
		const ribs = [-1, -0.92, -0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75, 0.92, 1].map((step): Point => [
			step * halfWidth * 0.98, spring - 0.05 + pointedArc(step * halfWidth, halfWidth, rise), step * halfWidth * 0.98 * direction,
		]);
		kit.add('stone', limb(ribs, [0.17], { sides: 6, steps: 26 }), { color: STONES[0] });
	}
	kit.add('stone', loft([{ y: 0, rx: 0.12 }, { y: 0.12, rx: 0.36 }, { y: 0.34, rx: 0.34 }], { sides: 8 }), { at: [0, spring + rise - 0.42, 0], color: STONES[2] });
}

/** Loose stones on the ground. */
export function scatterRubble(kit: Kit, random: Random, count: number, spot: () => Point) {
	for (let stone = 0; stone < count; stone++) {
		const size = random.between(0.08, 0.34);
		kit.add('stone', block(size * random.between(1, 1.7), size, size * random.between(0.9, 1.4), { cut: size * 0.22, rough: size * 0.1, random }), {
			at: spot(), turn: [random.around(0.5), random.around(3), random.around(0.5)], color: random.pick(STONES), paint: weather,
		});
	}
}
