/** The stone bridge: rows of slabs, the gates that turn gravity over, and the corners. */
import * as THREE from 'three';
import { PATH_HALF } from '../../core/tuning.ts';
import type { Run, Span, Turn } from '../../core/types.ts';
import { chippedBox, Kit } from '../kit.ts';
import { placeAt } from '../views.ts';
import { materials } from './look.ts';

const ROW_DEPTH = 4;
const MOST_ROWS = 150;
const DRAW_AHEAD = 240;
const DRAW_BEHIND = 24;

export class Bridge {
	private readonly layers: THREE.InstancedMesh[];
	private readonly stand = new THREE.Object3D();

	constructor(scene: THREE.Scene) {
		this.layers = (buildRow().children as THREE.Mesh[]).map((mesh) => {
			const layer = new THREE.InstancedMesh(mesh.geometry, mesh.material, MOST_ROWS);
			layer.receiveShadow = true;
			layer.frustumCulled = false;
			scene.add(layer);
			return layer;
		});
	}

	show(run: Run) {
		let count = 0;
		for (const span of run.spans) count = this.showSpan(run, span, count);
		for (const layer of this.layers) {
			layer.count = count;
			layer.instanceMatrix.needsUpdate = true;
		}
	}

	private showSpan(run: Run, span: Span, from: number): number {
		// The floor of a corner is part of the corner piece.
		const corner = run.corners.find((candidate) => candidate.leg === span.leg && candidate.at <= span.end);
		const end = Math.min(corner ? corner.at - PATH_HALF : span.end, run.at + DRAW_AHEAD);
		const skipped = Math.max(0, Math.floor((run.at - DRAW_BEHIND - span.at) / ROW_DEPTH));
		let count = from;
		for (let at = span.at + skipped * ROW_DEPTH; at < end && count < MOST_ROWS; at += ROW_DEPTH) {
			placeAt(this.stand, span.leg, at, 0, 0, span.side);
			this.stand.scale.z = Math.min(1, (end - at) / ROW_DEPTH);
			this.stand.updateMatrix();
			for (const layer of this.layers) layer.setMatrixAt(count, this.stand.matrix);
			count += 1;
		}
		return count;
	}
}

function buildRow() {
	const kit = new Kit(materials);
	for (const [x, lift] of [[-2.55, 0], [0, 0.02], [2.55, -0.02]]) {
		kit.add('stone', chippedBox(2.42, 0.7, 2.3, 0.07), { at: [x, -0.37 + lift, -1.17] });
		kit.add('stone', chippedBox(2.42, 0.7, 1.55, 0.07), { at: [x, -0.36 - lift, -3.18] });
	}
	for (const side of [-1, 1]) {
		kit.add('stoneDark', chippedBox(0.5, 1, 3.9, 0.1), { at: [side * 4.1, -0.22, -2] });
		kit.add('glowGlyph', new THREE.BoxGeometry(0.07, 0.03, 4), { at: [side * 1.27, 0, -2] });
		kit.add('glowGlyph', new THREE.BoxGeometry(0.06, 0.12, 2.2), { at: [side * 3.84, 0.12, -2] });
	}
	return kit
		.add('stoneDark', chippedBox(6.4, 1.1, 1.5, 0.2), { at: [0, -1.2, -2] })
		.add('stoneDark', chippedBox(3.2, 1.2, 0.9, 0.2), { at: [0, -2.2, -2] })
		.build();
}

export function createGate(): THREE.Object3D {
	const gate = new Kit(materials)
		.add('stone', new THREE.TorusGeometry(5.3, 0.6, 6, 14), { at: [0, 3.4, 0] })
		.add('glowGate', new THREE.TorusGeometry(4.65, 0.1, 6, 40), { at: [0, 3.4, 0] })
		.add('glowGate', new THREE.TorusGeometry(5.3, 0.05, 6, 14), { at: [0, 3.4, 0.62] })
		.build();
	const veil = new THREE.Mesh(new THREE.CircleGeometry(4.6, 40), new THREE.MeshBasicMaterial({
		color: '#3dffc0', transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
	}));
	veil.position.y = 3.4;
	return gate.add(veil);
}

const WALL_AT = -(PATH_HALF + 1.6);

/** The floor of a corner, and a wall with arrows that point into the turn. */
export function createCorner(turn: Turn): THREE.Object3D {
	const way = turn === 'left' ? -1 : 1;
	const kit = new Kit(materials);
	for (const x of [-2.8, 0, 2.8]) for (const z of [-2.8, 0, 2.8]) {
		kit.add('stone', chippedBox(2.68, 0.7, 2.68, 0.07), { at: [x, -0.36, z] });
	}
	kit.add('stoneDark', chippedBox(7.4, 1.6, 7.4, 0.3), { at: [0, -1.4, 0] })
		.add('stoneDark', chippedBox(4, 2.4, 4, 0.4), { at: [0, -3, 0] })
		.add('stone', chippedBox(12.5, 9, 1.8, 0.35), { at: [0, 3.4, WALL_AT] })
		.add('stoneDark', chippedBox(14, 1.4, 2.4, 0.3), { at: [0, 8.2, WALL_AT] })
		.add('stoneDark', chippedBox(0.6, 1.3, 8, 0.12), { at: [-way * 4.3, 0, 0] });
	for (const side of [-1, 1]) kit.add('stoneDark', chippedBox(1.9, 12, 2.6, 0.35), { at: [side * 6.6, 3.2, WALL_AT] });
	for (const x of [-2.6, 0, 2.6]) for (const half of [-1, 1]) {
		kit.add('glowDanger', chippedBox(1.9, 0.34, 0.16, 0.05), { at: [x, 3.2 + half * 0.58, WALL_AT + 0.95], turn: [0, 0, -half * way * 0.72] });
	}
	return kit.build();
}
