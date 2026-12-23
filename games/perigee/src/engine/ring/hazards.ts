/** The things in the way on the Ring: ice, wrecks, ramps and rails. */
import * as THREE from 'three';
import { RAIL, RAMP } from '../../core/tuning.ts';
import type { Hazard } from '../../core/types.ts';
import { chippedBox, Kit, roughStone } from '../kit.ts';
import { materials } from './look.ts';

export type RingHazard = 'low' | 'high' | 'hullBlock' | 'iceBlock' | 'ramp' | 'rail';
export const RING_HAZARDS: readonly RingHazard[] = ['low', 'high', 'hullBlock', 'iceBlock', 'ramp', 'rail'];

export const hazardKind = (hazard: Hazard): RingHazard => (hazard.kind !== 'block' ? hazard.kind : hazard.id % 3 ? 'hullBlock' : 'iceBlock');
export const buildHazard = (kind: RingHazard): THREE.Object3D => builders[kind]();

const RAIL_WEDGE = 2.8;

const builders: Record<RingHazard, () => THREE.Object3D> = {
	low() {
		const kit = new Kit(materials);
		for (const [x, tall, lean] of [[-0.95, 0.85, 0.25], [-0.5, 1.15, 0.05], [0, 0.95, -0.12], [0.45, 1.2, -0.05], [0.95, 0.8, -0.3]]) {
			kit.add('crystal', new THREE.CylinderGeometry(0.02, 0.3, tall, 5), { at: [x, tall / 2 - 0.05, -0.5 + lean], turn: [lean * 0.7, x * 3, lean] });
		}
		return kit.add('glowWarn', chippedBox(2.3, 0.09, 0.16, 0.03), { at: [0, 0.05, 0.05] }).build();
	},
	high() {
		const kit = new Kit(materials).add('hull', chippedBox(2.5, 0.95, 0.8, 0.1), { at: [0, 2.05, -0.6] });
		for (const x of [-0.8, 0, 0.8]) kit.add('hullDark', chippedBox(0.3, 1.1, 0.95, 0.06), { at: [x, 2.05, -0.6], turn: [0, 0, 0.35] });
		for (const x of [-1.2, 1.2]) kit.add('hullDark', new THREE.CylinderGeometry(0.06, 0.09, 1.7, 6), { at: [x, 0.8, -0.6] });
		return kit.add('glowWarn', chippedBox(2.4, 0.12, 0.1, 0.03), { at: [0, 1.52, -0.16] }).build();
	},
	hullBlock() {
		const lean = [0.05, 0.08, 0.04] as const;
		const kit = new Kit(materials).add('hull', chippedBox(2.15, 3.7, 2.8, 0.3), { at: [0, 1.7, -1.7], turn: lean });
		for (const y of [0.8, 1.7, 2.6]) kit.add('hullDark', chippedBox(2.3, 0.22, 2.95, 0.05), { at: [0, y, -1.7], turn: lean });
		for (const x of [-0.85, 0.85]) kit.add('glowWarn', chippedBox(0.1, 2.3, 0.1, 0.03), { at: [x, 1.6, -0.22] });
		return kit
			.add('hullDark', chippedBox(1.1, 0.7, 0.2, 0.08), { at: [0.1, 2.15, -0.25] })
			.add('hullDark', new THREE.CylinderGeometry(0.04, 0.04, 1.6, 5), { at: [-0.6, 4.1, -2], turn: [0.2, 0, 0.3] })
			.build();
	},
	iceBlock() {
		return new Kit(materials)
			.add('ice', roughStone(3), { at: [0, 1.4, -1.7], turn: [0, 0.6, 0.1], size: [1.1, 2.5, 1.5] })
			.add('ice', roughStone(8), { at: [0.55, 0.7, -0.9], turn: [0, 0, -0.3], size: [0.65, 1.2, 0.7] })
			.add('crystal', new THREE.CylinderGeometry(0.02, 0.35, 2.2, 5), { at: [-0.7, 1.3, -0.8], turn: [0.2, 0, 0.28] })
			.add('glowWarn', chippedBox(2.2, 0.12, 0.16, 0.03), { at: [0, 0.06, 0.05] })
			.build();
	},
	ramp() {
		const kit = new Kit(materials).add('ice', wedge(RAMP.meters, RAMP.height, 2.3));
		const slope = Math.atan2(RAMP.height, RAMP.meters);
		for (const step of [1.2, 2.6, 4, 5.4]) for (const side of [-1, 1]) {
			kit.add('glowCool', new THREE.BoxGeometry(0.95, 0.05, 0.2), { at: [side * 0.38, step * Math.tan(slope) + 0.02, -step], turn: [slope, side * -0.5, 0] });
		}
		return kit.build();
	},
	// The beam is 1 meter long here. placeHazard stretches it to the length of the rail.
	rail() {
		const rail = new Kit(materials)
			.add('hull', wedge(RAIL_WEDGE + 0.2, RAIL.height - 0.03, 1.3))
			.add('glowCool', new THREE.BoxGeometry(0.9, 0.05, 0.22), { at: [0, 0.6, -1.4], turn: [0.38, 0, 0] })
			.build();
		const beam = new Kit(materials)
			.add('hull', new THREE.BoxGeometry(0.62, 0.26, 1), { at: [0, RAIL.height - 0.16, -0.5] })
			.add('hullDark', new THREE.BoxGeometry(0.3, 0.75, 1), { at: [0, RAIL.height - 0.62, -0.5] })
			.add('glowCool', new THREE.BoxGeometry(0.1, 0.03, 1), { at: [-0.25, RAIL.height - 0.02, -0.5] })
			.add('glowCool', new THREE.BoxGeometry(0.1, 0.03, 1), { at: [0.25, RAIL.height - 0.02, -0.5] })
			.build();
		beam.name = 'beam';
		beam.position.z = -RAIL_WEDGE;
		return rail.add(beam);
	},
};

/** A slope that rises away from the runner. */
function wedge(length: number, height: number, width: number) {
	const side = new THREE.Shape().moveTo(0, -0.1).lineTo(length, -0.1).lineTo(length, height).closePath();
	return new THREE.ExtrudeGeometry(side, { depth: width, bevelEnabled: false }).rotateY(Math.PI / 2).translate(-width / 2, 0, 0);
}
