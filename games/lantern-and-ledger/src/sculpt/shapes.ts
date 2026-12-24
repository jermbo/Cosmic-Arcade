/** The shapes everything is carved from. All of them have flat, cut faces. */
import * as THREE from 'three';
import { ConvexGeometry } from 'three/addons/geometries/ConvexGeometry.js';
import type { Random } from './random.ts';

export type Point = [x: number, y: number, z: number];

export const toVector = ([x, y, z]: Point) => new THREE.Vector3(x, y, z);

/** A solid stretched over loose points, like a chipped stone. */
export function carve(points: Point[]): THREE.BufferGeometry {
	return new ConvexGeometry(points.map(toVector));
}

interface BlockOptions {
	/** How much is cut off each edge. */
	cut?: number;
	/** How far each corner may wander. */
	rough?: number;
	random?: Random;
}

/** A block with cut edges. With `rough` it looks cut by hand. */
export function block(width: number, height: number, depth: number, { cut = 0.03, rough = 0, random }: BlockOptions = {}) {
	const half = [width / 2, height / 2, depth / 2];
	const wander = () => (random ? random.around(rough) : 0);
	const points: Point[] = [];
	for (const signX of [-1, 1]) {
		for (const signY of [-1, 1]) {
			for (const signZ of [-1, 1]) {
				for (let outerAxis = 0; outerAxis < 3; outerAxis++) {
					const reach = half.map((size, axis) => (axis === outerAxis ? size : Math.max(size - cut, 0.001)));
					points.push([signX * reach[0] + wander(), signY * reach[1] + wander(), signZ * reach[2] + wander()]);
				}
			}
		}
	}
	return carve(points);
}

interface SkinOptions {
	/** Joins the last column to the first. */
	wrap?: boolean;
	capped?: boolean;
	keep?: (row: number, column: number) => boolean;
}

/** Stretches a surface over rows of points. Rows go up, columns go round to the right, seen from outside. */
export function skin(rows: THREE.Vector3[][], { wrap = false, capped = false, keep }: SkinOptions = {}) {
	const corners: number[] = [];
	const triangle = (...points: THREE.Vector3[]) => {
		for (const point of points) corners.push(point.x, point.y, point.z);
	};
	const columns = rows[0].length;
	for (let row = 0; row < rows.length - 1; row++) {
		for (let column = 0; column < (wrap ? columns : columns - 1); column++) {
			if (keep && !keep(row, column)) continue;
			const right = (column + 1) % columns;
			triangle(rows[row][column], rows[row][right], rows[row + 1][right]);
			triangle(rows[row][column], rows[row + 1][right], rows[row + 1][column]);
		}
	}
	if (capped) {
		closeEnd(rows[0], (a, b, middle) => triangle(b, a, middle));
		closeEnd(rows[rows.length - 1], (a, b, middle) => triangle(a, b, middle));
	}
	const geometry = new THREE.BufferGeometry();
	geometry.setAttribute('position', new THREE.Float32BufferAttribute(corners, 3));
	geometry.computeVertexNormals();
	return geometry;
}

function closeEnd(ring: THREE.Vector3[], addFace: (a: THREE.Vector3, b: THREE.Vector3, middle: THREE.Vector3) => void) {
	const middle = ring.reduce((sum, point) => sum.add(point), new THREE.Vector3()).divideScalar(ring.length);
	ring.forEach((point, index) => addFace(point, ring[(index + 1) % ring.length], middle));
}

/** One slice of a loft: its height, its two radii and where its middle is. */
export interface Slice {
	y: number;
	rx: number;
	rz?: number;
	x?: number;
	z?: number;
	/** Depth of the cloth folds, as a part of the radius. */
	fold?: number;
	/** Pushes the front middle out, like the keel of a breastplate. */
	keel?: number;
}

interface LoftOptions {
	sides?: number;
	folds?: number;
	capped?: boolean;
	/** Turns the corners, so that a flat side or an edge faces the front. */
	twist?: number;
}

/** A solid of stacked rings, listed from the bottom up. Good for bodies, robes, bottles and columns. */
export function loft(slices: Slice[], { sides = 9, folds = 0, capped = true, twist = 0 }: LoftOptions = {}) {
	const rows = slices.map(({ y, rx, rz = rx, x = 0, z = 0, fold = 0, keel = 0 }) =>
		Array.from({ length: sides }, (_, side) => {
			const angle = (side / sides) * Math.PI * 2 + twist;
			const wave = 1 + fold * Math.cos(angle * folds);
			const front = Math.max(0, Math.cos(angle)) ** 6 * keel;
			return new THREE.Vector3(x + Math.sin(angle) * rx * wave, y, z + Math.cos(angle) * rz * wave + front);
		}),
	);
	return skin(rows, { wrap: true, capped });
}

/** A round bar along a curve that can change thickness: roots, arms, ribs, hooks. */
export function limb(points: Point[], radii: number[], { sides = 6, steps = points.length * 3 } = {}) {
	const curve = new THREE.CatmullRomCurve3(points.map(toVector));
	const { normals, binormals } = curve.computeFrenetFrames(steps);
	const rows = Array.from({ length: steps + 1 }, (_, step) => {
		const middle = curve.getPointAt(step / steps);
		const radius = blend(radii, step / steps);
		return Array.from({ length: sides }, (_, side) => {
			const angle = (side / sides) * Math.PI * 2;
			return middle
				.clone()
				.addScaledVector(normals[step], Math.cos(angle) * radius)
				.addScaledVector(binormals[step], Math.sin(angle) * radius);
		});
	});
	return skin(rows, { wrap: true, capped: true });
}

/** Reads a list of numbers as one smooth line, at a place from 0 to 1. */
export function blend(values: number[], place: number): number {
	const at = Math.min(Math.max(place, 0), 1) * (values.length - 1);
	const left = Math.min(Math.floor(at), values.length - 1);
	const right = Math.min(left + 1, values.length - 1);
	return THREE.MathUtils.lerp(values[left], values[right], at - left);
}

/** The height of a pointed arch above its springing line, at a distance from the middle. */
export function pointedArc(offset: number, halfWidth: number, rise: number): number {
	const { radius, middle } = pointedCircle(halfWidth, rise);
	return Math.sqrt(Math.max(0, radius ** 2 - (Math.abs(offset) + middle) ** 2));
}

/** A pointed arch is two parts of a circle. Each circle has its middle past the centre line. */
export function pointedCircle(halfWidth: number, rise: number) {
	const radius = (halfWidth ** 2 + rise ** 2) / (2 * halfWidth);
	return { radius, middle: radius - halfWidth };
}
