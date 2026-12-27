// The 3D shape of each block and fitting, in a cell of 1 × 1 × 1.
// Points are [x, y, z] as on the plan: x to the right, y to the front, z up. Each shape faces the back.
import { BufferGeometry, Float32BufferAttribute } from 'three';
import { FITTINGS } from '../config/blocks.ts';
import { fittingOf, isBlock, shapeOf } from '../engine/cell.ts';

type Point = [number, number, number];
interface Solid {
	faces: Point[][];
	/** Makes the color of this piece darker or lighter. */
	shade: number;
}

function box(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, shade = 1): Solid {
	return {
		shade,
		faces: [
			[[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]],
			[[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]],
			[[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]],
			[[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]],
			[[x0, y0, z0], [x0, y1, z0], [x0, y1, z1], [x0, y0, z1]],
			[[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]],
		],
	};
}

function spike(x: number, y: number): Solid {
	const reach = 0.2;
	const base: Point[] = [[x - reach, y - reach, 0], [x + reach, y - reach, 0], [x + reach, y + reach, 0], [x - reach, y + reach, 0]];
	return { shade: 1, faces: base.map((point, side) => [point, base[(side + 1) % 4], [x, y, 0.85]]) };
}

const RAMP: Solid = {
	shade: 1,
	faces: [
		[[0, 0, 1], [1, 0, 1], [1, 1, 0], [0, 1, 0]],
		[[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]],
		[[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0]],
		[[0, 0, 0], [0, 0, 1], [0, 1, 0]],
		[[1, 0, 0], [1, 0, 1], [1, 1, 0]],
	],
};

/** In the order of SHAPES. */
const SHAPE_SOLIDS: Solid[][] = [
	[box(0, 0, 0, 1, 1, 1)],
	[RAMP],
	[box(0, 0, 0, 1, 1, 0.5), box(0, 0, 0.5, 1, 0.5, 1)],
	[box(0.32, 0.32, 0, 0.68, 0.68, 1)],
	[box(0, 0, 0, 1, 1, 0.5)],
	[box(0, 0, 0, 1, 0.14, 1)],
];

const FITTING_SOLIDS: Record<string, Solid[]> = {
	door: [box(0, 0.38, 0, 1, 0.62, 1), box(0.12, 0.34, 0.1, 0.88, 0.66, 0.9, 1.25)],
	hatch: [box(0, 0, 0.8, 1, 1, 1), box(0.35, 0.8, 1, 0.65, 0.9, 1.06, 0.6)],
	ladder: [...[0.05, 0.3, 0.55, 0.8].map((z) => box(0.15, 0.02, z, 0.85, 0.14, z + 0.12)), box(0.1, 0, 0, 0.2, 0.12, 1, 0.8), box(0.8, 0, 0, 0.9, 0.12, 1, 0.8)],
	storage: [box(0.1, 0.18, 0, 0.9, 0.82, 0.55), box(0.06, 0.14, 0.55, 0.94, 0.86, 0.72, 1.2)],
	workstation: [box(0.03, 0.12, 0, 0.97, 0.88, 0.55), box(0.12, 0.2, 0.55, 0.5, 0.6, 0.95, 1.4)],
	bed: [box(0.1, 0.02, 0, 0.9, 0.98, 0.3), box(0.18, 0.06, 0.3, 0.82, 0.3, 0.42, 1.7)],
	spikes: [spike(0.27, 0.27), spike(0.73, 0.27), spike(0.27, 0.73), spike(0.73, 0.73)],
	turret: [box(0.3, 0.3, 0, 0.7, 0.7, 0.45, 0.8), box(0.22, 0.25, 0.45, 0.78, 0.8, 0.85), box(0.43, -0.12, 0.58, 0.57, 0.25, 0.72, 0.5)],
	'dart-trap': [box(0.05, 0.1, 0, 0.95, 0.9, 0.9), ...[0.25, 0.5, 0.75].map((x) => box(x - 0.06, 0, 0.5, x + 0.06, 0.1, 0.62, 0.4))],
	'blade-trap': [box(0.4, 0.4, 0, 0.6, 0.6, 0.6, 0.7), box(0, 0.42, 0.45, 1, 0.58, 0.53, 1.3), box(0.42, 0, 0.45, 0.58, 1, 0.53, 1.3)],
	'electric-fence': [box(0.42, 0.42, 0, 0.58, 0.58, 1, 0.7), box(0.34, 0.34, 0.3, 0.66, 0.66, 0.42, 1.4), box(0.34, 0.34, 0.7, 0.66, 0.66, 0.82, 1.4)],
	generator: [box(0.06, 0.15, 0.08, 0.94, 0.85, 0.7), box(0.15, 0.25, 0.7, 0.4, 0.5, 0.95, 0.6)],
	battery: [box(0.08, 0.2, 0, 0.92, 0.8, 0.6), box(0.2, 0.4, 0.6, 0.32, 0.6, 0.72, 1.6), box(0.68, 0.4, 0.6, 0.8, 0.6, 0.72, 1.6)],
	relay: [box(0.42, 0.42, 0, 0.58, 0.58, 0.5, 0.7), box(0.34, 0.34, 0.5, 0.66, 0.66, 0.66, 1.2)],
	light: [box(0.44, 0.44, 0, 0.56, 0.56, 0.6, 0.5), box(0.3, 0.3, 0.6, 0.7, 0.7, 0.92, 1.3)],
};

const minus = (a: Point, b: Point): Point => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: Point, b: Point): Point => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a: Point, b: Point): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const CORNERS = [[0, 0], [1, 0], [1, 1], [0, 1]];

function centerOf(points: Point[]): Point {
	const sum = points.reduce<Point>((total, point) => [total[0] + point[0], total[1] + point[1], total[2] + point[2]], [0, 0, 0]);
	return [sum[0] / points.length, sum[1] / points.length, sum[2] / points.length];
}

/** Turns flat faces into triangles that look outward. The middle of the cell becomes the middle of the shape. */
function toGeometry(solids: Solid[]): BufferGeometry {
	const positions: number[] = [];
	const normals: number[] = [];
	const colors: number[] = [];
	const uvs: number[] = [];
	for (const { faces, shade } of solids) {
		const middle = centerOf(faces.flat());
		for (const face of faces) {
			let normal = cross(minus(face[1], face[0]), minus(face[2], face[0]));
			const isInward = dot(normal, minus(face[0], middle)) < 0;
			if (isInward) normal = [-normal[0], -normal[1], -normal[2]];
			const length = Math.hypot(...normal);
			for (let at = 1; at < face.length - 1; at++) {
				// The plan is left-handed and Three.js is right-handed, so the order is the other way around.
				const corners = isInward ? [0, at, at + 1] : [0, at + 1, at];
				for (const corner of corners) {
					const [x, y, z] = face[corner];
					positions.push(x - 0.5, z, y - 0.5);
					normals.push(normal[0] / length, normal[2] / length, normal[1] / length);
					colors.push(shade, shade, shade);
					uvs.push(...CORNERS[corner]);
				}
			}
		}
	}
	const geometry = new BufferGeometry();
	geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
	geometry.setAttribute('normal', new Float32BufferAttribute(normals, 3));
	geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
	geometry.setAttribute('uv', new Float32BufferAttribute(uvs, 2));
	return geometry;
}

const made = new Map<string, BufferGeometry>();

/** One name for each different shape. Blocks of one shape are drawn together. */
export const shapeKey = (cell: number): string => (isBlock(cell) ? `shape-${shapeOf(cell)}` : FITTINGS[fittingOf(cell)].id);

export function geometryOf(key: string): BufferGeometry {
	let geometry = made.get(key);
	if (!geometry) {
		geometry = toGeometry(key.startsWith('shape-') ? SHAPE_SOLIDS[Number(key.slice(6))] : FITTING_SOLIDS[key]);
		made.set(key, geometry);
	}
	return geometry;
}

/** A small person made of boxes. The feet are at the bottom of the cell. */
export function figureGeometry(isZombie: boolean): BufferGeometry {
	const legs = [box(0.3, 0.42, 0, 0.47, 0.6, 0.72, 0.5), box(0.53, 0.42, 0, 0.7, 0.6, 0.72, 0.5)];
	const body = [box(0.26, 0.36, 0.72, 0.74, 0.66, 1.36), box(0.36, 0.36, 1.4, 0.66, 0.66, 1.74, 0.85)];
	const arms = isZombie ? [box(0.14, 0, 1.12, 0.27, 0.5, 1.26, 0.85), box(0.73, -0.06, 1.08, 0.86, 0.5, 1.22, 0.85)] : [box(0.13, 0.42, 0.75, 0.26, 0.6, 1.32, 0.85), box(0.74, 0.42, 0.75, 0.87, 0.6, 1.32, 0.85)];
	return toGeometry([...legs, ...body, ...arms]);
}
