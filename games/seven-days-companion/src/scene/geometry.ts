// The 3D geometry of each block and fitting. What they look like is in engine/solids.ts.
import { BufferGeometry, Float32BufferAttribute, Matrix4, Quaternion, Vector3 } from 'three';
import { FITTINGS } from '../config/blocks.ts';
import { block, fitting, fittingOf, isBlock, shapeOf, tiltOf, turnOf } from '../engine/cell.ts';
import { cross, dot, minus, orient, placeSolid } from '../engine/orient.ts';
import type { PlacedSolid } from '../engine/orient.ts';
import { box, solidsOf } from '../engine/solids.ts';
import type { Point } from '../engine/solids.ts';

/** The corners of a face on the texture with the ink lines. */
const CORNERS = [[0, 0], [1, 0], [1, 1], [0, 1]] as const;
/** The middle of the texture has no line. */
const NO_LINE = [0.5, 0.5] as const;

/** `floor` is the height on the plan that becomes 0 in 3D. */
function toGeometry(solids: PlacedSolid[], floor: number): BufferGeometry {
	const positions: number[] = [];
	const normals: number[] = [];
	const colors: number[] = [];
	const uvs: number[] = [];
	for (const { sides, shade } of solids) {
		for (const { points, normal, isPlain } of sides) {
			const hasLines = !isPlain && points.length <= CORNERS.length;
			const isInward = dot(cross(minus(points[1], points[0]), minus(points[2], points[0])), normal) < 0;
			for (let at = 1; at < points.length - 1; at++) {
				// The plan is left-handed and Three.js is right-handed, so the order is the other way around.
				for (const corner of isInward ? [0, at, at + 1] : [0, at + 1, at]) {
					const [x, y, z] = points[corner];
					positions.push(x - 0.5, z - floor, y - 0.5);
					normals.push(normal[0], normal[2], normal[1]);
					colors.push(shade, shade, shade);
					uvs.push(...(hasLines ? CORNERS[corner] : NO_LINE));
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

/** The geometry of a cell that stands upright and faces the back. Its middle is the middle of the cell. */
export function geometryOf(cell: number): BufferGeometry {
	const key = shapeKey(cell);
	let geometry = made.get(key);
	if (!geometry) {
		const upright = isBlock(cell) ? block(0, shapeOf(cell)) : fitting(fittingOf(cell));
		geometry = toGeometry(solidsOf(upright).map((solid) => placeSolid(solid)), 0.5);
		made.set(key, geometry);
	}
	return geometry;
}

const rotations = new Map<number, Quaternion>();

/** How a cell lies, for Three.js. */
export function rotationOf(cell: number): Quaternion {
	const [tilt, turn] = [tiltOf(cell), turnOf(cell)];
	const way = tilt * 4 + turn;
	let rotation = rotations.get(way);
	if (!rotation) {
		const axis = (direction: Point) => {
			const [x, y, z] = orient(direction, tilt, turn);
			return new Vector3(x, z, y);
		};
		rotation = new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(axis([1, 0, 0]), axis([0, 0, 1]), axis([0, 1, 0])));
		rotations.set(way, rotation);
	}
	return rotation;
}

/** A small person made of boxes. The feet are at the bottom of the cell. */
export function figureGeometry(isZombie: boolean): BufferGeometry {
	const legs = [box(0.3, 0.42, 0, 0.47, 0.6, 0.72, 0.5), box(0.53, 0.42, 0, 0.7, 0.6, 0.72, 0.5)];
	const body = [box(0.26, 0.36, 0.72, 0.74, 0.66, 1.36), box(0.36, 0.36, 1.4, 0.66, 0.66, 1.74, 0.85)];
	const arms = isZombie ? [box(0.14, 0, 1.12, 0.27, 0.5, 1.26, 0.85), box(0.73, -0.06, 1.08, 0.86, 0.5, 1.22, 0.85)] : [box(0.13, 0.42, 0.75, 0.26, 0.6, 1.32, 0.85), box(0.74, 0.42, 0.75, 0.87, 0.6, 1.32, 0.85)];
	return toGeometry([...legs, ...body, ...arms].map((solid) => placeSolid(solid)), 0);
}
