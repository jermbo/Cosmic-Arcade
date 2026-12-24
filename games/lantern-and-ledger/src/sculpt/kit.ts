/** Collects carved shapes and welds them into a few meshes, one for each material. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { MaterialName, Materials } from '../world/materials.ts';
import { createRandom } from './random.ts';
import type { Point } from './shapes.ts';

export interface Placement {
	at?: Point;
	turn?: Point;
	size?: Point | number;
}

/** May change the color of one face, from where the face is and which way it looks. */
export type Paint = (color: THREE.Color, middle: THREE.Vector3, normal: THREE.Vector3) => void;

export interface Finish extends Placement {
	color?: THREE.ColorRepresentation;
	/** How much the faces differ from each other in brightness. */
	vary?: number;
	paint?: Paint;
}

export interface Kit {
	add(material: MaterialName, geometry: THREE.BufferGeometry, finish?: Finish): void;
	/** Everything added in `build` moves together. */
	inside(placement: Placement, build: () => void): void;
	finish(): THREE.Group;
}

const NO_SHADOW: readonly MaterialName[] = ['glow', 'unlit', 'glass'];

export function createKit(materials: Materials, seed = 1): Kit {
	const random = createRandom(seed);
	const shapes = new Map<MaterialName, THREE.BufferGeometry[]>();
	const places = [new THREE.Matrix4()];

	return {
		add(material, geometry, finish = {}) {
			const shape = geometry.index ? geometry.toNonIndexed() : geometry;
			for (const name of Object.keys(shape.attributes)) if (name !== 'position' && name !== 'normal') shape.deleteAttribute(name);
			shape.applyMatrix4(places[places.length - 1].clone().multiply(toMatrix(finish)));
			colorFaces(shape, finish, random.around);
			const list = shapes.get(material) ?? [];
			list.push(shape);
			shapes.set(material, list);
		},
		inside(placement, build) {
			places.push(places[places.length - 1].clone().multiply(toMatrix(placement)));
			build();
			places.pop();
		},
		finish() {
			const group = new THREE.Group();
			for (const [material, list] of shapes) {
				const mesh = new THREE.Mesh(mergeGeometries(list), materials[material]);
				mesh.castShadow = !NO_SHADOW.includes(material);
				// Thin leaves in the shadow of their own plant turn black.
				mesh.receiveShadow = mesh.castShadow && material !== 'plant';
				group.add(mesh);
			}
			return group;
		},
	};
}

function toMatrix({ at = [0, 0, 0], turn = [0, 0, 0], size = 1 }: Placement) {
	const scale = typeof size === 'number' ? new THREE.Vector3(size, size, size) : new THREE.Vector3(...size);
	return new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)), scale);
}

function colorFaces(shape: THREE.BufferGeometry, { color = '#ffffff', vary = 0.1, paint }: Finish, around: (amount: number) => number) {
	const { position, normal } = shape.attributes;
	const colors = new Float32Array(position.count * 3);
	const base = new THREE.Color(color);
	const face = new THREE.Color();
	const middle = new THREE.Vector3();
	const facing = new THREE.Vector3();
	const corner = new THREE.Vector3();
	for (let first = 0; first < position.count; first += 3) {
		middle.set(0, 0, 0);
		for (let index = first; index < first + 3; index++) middle.add(corner.fromBufferAttribute(position, index));
		middle.divideScalar(3);
		facing.fromBufferAttribute(normal, first);
		face.copy(base).multiplyScalar(1 + around(vary));
		paint?.(face, middle, facing);
		for (let index = first; index < first + 3; index++) face.toArray(colors, index * 3);
	}
	shape.setAttribute('color', new THREE.BufferAttribute(colors, 3));
}
