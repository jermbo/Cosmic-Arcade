/** Small tools for building things out of simple shapes, with few draw calls. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

type Triple = readonly [number, number, number];
interface Placement {
	at?: Triple;
	turn?: Triple;
	size?: Triple;
}

/** Collects shapes, then welds all the shapes of one material into one mesh. */
export class Kit<Name extends string> {
	private readonly shapes = new Map<Name, THREE.BufferGeometry[]>();
	private readonly materials: Record<Name, THREE.Material>;

	constructor(materials: Record<Name, THREE.Material>) {
		this.materials = materials;
	}

	add(material: Name, geometry: THREE.BufferGeometry, { at = [0, 0, 0], turn = [0, 0, 0], size = [1, 1, 1] }: Placement = {}): this {
		const shape = geometry.index ? geometry.toNonIndexed() : geometry.clone();
		shape.deleteAttribute('uv');
		shape.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)), new THREE.Vector3(...size)));
		this.shapes.set(material, [...(this.shapes.get(material) ?? []), shape]);
		return this;
	}

	build(): THREE.Group {
		const group = new THREE.Group();
		for (const [name, list] of this.shapes) {
			const mesh = new THREE.Mesh(mergeGeometries(list), this.materials[name]);
			mesh.castShadow = !name.startsWith('glow');
			mesh.receiveShadow = true;
			mesh.frustumCulled = false;
			group.add(mesh);
		}
		return group;
	}
}

/** A box with cut corners. It catches the light much better than a plain box. */
export function chippedBox(width: number, height: number, depth: number, cut = 0.12): THREE.BufferGeometry {
	const x = width / 2 - cut;
	const y = height / 2 - cut;
	const outline = new THREE.Shape();
	outline.moveTo(-x, -y - cut).lineTo(x, -y - cut).lineTo(x + cut, -y).lineTo(x + cut, y)
		.lineTo(x, y + cut).lineTo(-x, y + cut).lineTo(-x - cut, y).lineTo(-x - cut, -y).closePath();
	const inner = depth - cut * 2;
	return new THREE.ExtrudeGeometry(outline, { depth: inner, bevelEnabled: true, bevelThickness: cut, bevelSize: 0, bevelSegments: 1 }).translate(0, 0, -inner / 2);
}

/** A rough stone or a lump of ice. */
export function roughStone(seed: number, detail = 1): THREE.BufferGeometry {
	const geometry = new THREE.IcosahedronGeometry(1, detail);
	const points = geometry.attributes.position as THREE.BufferAttribute;
	const point = new THREE.Vector3();
	for (let index = 0; index < points.count; index++) {
		point.fromBufferAttribute(points, index);
		const lump = Math.sin(point.x * 3.1 + seed) * Math.cos(point.y * 2.7 + seed * 2) * Math.sin(point.z * 3.7 - seed);
		point.multiplyScalar(0.85 + lump * 0.4);
		points.setXYZ(index, point.x, point.y, point.z);
	}
	geometry.computeVertexNormals();
	return geometry;
}

export interface Scatter {
	count: number;
	length: number;
	nearest: number;
	farthest: number;
	low: number;
	high: number;
	smallest: number;
	largest: number;
}

/** Many copies of one shape on both sides of the path, never on it. */
export function scatter(geometry: THREE.BufferGeometry, material: THREE.Material, random: () => number, spread: Scatter): THREE.InstancedMesh {
	const mesh = new THREE.InstancedMesh(geometry, material, spread.count);
	const stand = new THREE.Object3D();
	for (let index = 0; index < spread.count; index++) {
		const far = random() ** 1.7;
		const across = spread.nearest + (spread.farthest - spread.nearest) * far;
		stand.position.set(across * (random() < 0.5 ? -1 : 1), spread.low + (spread.high - spread.low) * random(), -random() * spread.length);
		stand.rotation.set(random() * 6, random() * 6, random() * 6);
		const size = spread.smallest + (spread.largest - spread.smallest) * random() ** 2 * (0.25 + far);
		stand.scale.set(size * (0.8 + random() * 0.7), size * (0.6 + random() * 0.5), size);
		stand.updateMatrix();
		mesh.setMatrixAt(index, stand.matrix);
	}
	mesh.frustumCulled = false;
	return mesh;
}
