/** The things in the way in the Temple: a roller, a hanging blade and an idol. */
import * as THREE from 'three';
import { chippedBox, Kit } from '../kit.ts';
import { materials } from './look.ts';

export type TempleHazard = 'low' | 'high' | 'block';
export const TEMPLE_HAZARDS: readonly TempleHazard[] = ['low', 'high', 'block'];
export const buildHazard = (kind: TempleHazard): THREE.Object3D => builders[kind]();

const SIDES = [-1, 1] as const;
const LYING = [0, 0, Math.PI / 2] as const;

const builders: Record<TempleHazard, () => THREE.Object3D> = {
	low() {
		const kit = new Kit(materials).add('stone', new THREE.CylinderGeometry(0.44, 0.44, 2.45, 9), { at: [0, 0.42, -0.55], turn: LYING });
		for (const side of SIDES) {
			kit.add('stoneDark', new THREE.CylinderGeometry(0.54, 0.54, 0.28, 9), { at: [side * 1.02, 0.46, -0.55], turn: LYING });
			kit.add('glowDanger', new THREE.TorusGeometry(0.46, 0.05, 5, 9), { at: [side * 0.35, 0.42, -0.55], turn: [0, Math.PI / 2, 0] });
		}
		return kit.build();
	},
	high() {
		const blade = new THREE.Shape().moveTo(-1.2, 0).lineTo(1.2, 0).lineTo(1.05, -0.62).quadraticCurveTo(0, -1, -1.05, -0.62).closePath();
		const kit = new Kit(materials)
			.add('stone', chippedBox(2.5, 0.75, 1, 0.12), { at: [0, 2.75, -0.6] })
			.add('blade', new THREE.ExtrudeGeometry(blade, { depth: 0.1, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.03, bevelSegments: 1 }), { at: [0, 2.42, -0.65] })
			.add('glowDanger', chippedBox(2.3, 0.09, 0.1, 0.03), { at: [0, 2.42, -0.07] });
		for (const side of SIDES) kit.add('stoneDark', chippedBox(0.17, 2.6, 0.4, 0.05), { at: [side * 1.2, 1.25, -0.6] });
		return kit.build();
	},
	/** A stern idol with one burning seam for eyes. */
	block() {
		const kit = new Kit(materials)
			.add('stoneDark', chippedBox(2.3, 0.6, 2.7, 0.12), { at: [0, 0.3, -1.6] })
			.add('stone', chippedBox(1.75, 2, 1.9, 0.25), { at: [0, 1.5, -1.65] })
			.add('stone', chippedBox(2.15, 0.6, 2.2, 0.18), { at: [0, 2.6, -1.6] })
			.add('stoneDark', chippedBox(1, 0.7, 1.5, 0.2), { at: [0, 3.15, -1.7] })
			.add('stoneDark', chippedBox(0.34, 1.2, 0.4, 0.08), { at: [0, 1.65, -0.65] })
			.add('glowDanger', chippedBox(0.75, 0.07, 0.1, 0.02), { at: [0, 0.95, -0.67] });
		for (const side of SIDES) {
			kit.add('stoneDark', new THREE.CylinderGeometry(0.04, 0.2, 0.95, 5), { at: [side * 0.92, 3.2, -1.2], turn: [0, 0, side * -0.32] });
			kit.add('glowDanger', chippedBox(0.52, 0.12, 0.12, 0.03), { at: [side * 0.48, 2.12, -0.68], turn: [0, 0, side * 0.22] });
			kit.add('stoneDark', chippedBox(0.3, 1.5, 0.5, 0.08), { at: [side * 0.88, 1.35, -0.85] });
		}
		return kit.build();
	},
};
