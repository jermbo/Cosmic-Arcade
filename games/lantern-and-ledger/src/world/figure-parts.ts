/** Parts that more than one figure wears. */
import * as THREE from 'three';
import { blend, skin } from '../sculpt/shapes.ts';

interface HoodOptions {
	width: number;
	height: number;
	/** From the front edge to the back. */
	depth: number;
	/** How far the top edge hangs over the face. */
	overhang: number;
}

/** An open hood round the middle of a head. The front looks to +z. */
export function hood({ width, height, depth, overhang }: HoodOptions): THREE.BufferGeometry {
	const slices = 7;
	const ribs = 12;
	const widest = 2.35;
	const rows = Array.from({ length: slices }, (_, slice) => {
		const back = slice / (slices - 1);
		const size = blend([0.93, 1.04, 1.06, 1, 0.86, 0.6, 0.12], back);
		return Array.from({ length: ribs + 1 }, (_, rib) => {
			const angle = (rib / ribs - 0.5) * 2 * widest;
			const crown = Math.max(0, Math.cos(angle));
			const crease = 1 + (rib % 2 ? 0.025 : -0.02);
			return new THREE.Vector3(
				Math.sin(angle) * width * size * crease,
				Math.cos(angle) * height * size * crease + crown ** 5 * height * 0.16 * (1 - back) - back * height * 0.12,
				depth * (0.5 - back) + crown ** 2 * overhang * (1 - back) ** 2,
			);
		});
	});
	return skin(rows);
}
