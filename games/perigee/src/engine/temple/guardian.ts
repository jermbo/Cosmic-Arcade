/** The guardian: two stone hands that reach in from behind the hero. */
import * as THREE from 'three';
import type { Run } from '../../core/types.ts';
import { chippedBox, Kit } from '../kit.ts';
import { FLOOR, type Rig } from '../rig.ts';
import { materials } from './look.ts';

const SIDES = [-1, 1] as const;

export class Guardian {
	private readonly hands: { hand: THREE.Group; side: number }[];
	private readonly glare = new THREE.PointLight('#ff3b1c', 0, 26, 1.4);
	private near = 0;

	constructor(rig: Rig) {
		this.hands = SIDES.map((side) => ({ side, hand: buildHand(side) }));
		this.glare.position.set(0, FLOOR + 3.4, 5);
		rig.root.add(this.glare, ...this.hands.map(({ hand }) => hand));
	}

	reset() {
		this.near = 0;
	}

	move(run: Run, seconds: number) {
		const wanted = run.endReason === 'caught' ? 1.25 : run.danger;
		this.near += (wanted - this.near) * (1 - Math.exp(-3.4 * seconds));
		for (const { hand, side } of this.hands) {
			const reach = Math.max(0, Math.sin(run.seconds * 7 + side * 1.57));
			const grip = Math.max(0, this.near - 0.75) * 3.4;
			hand.visible = this.near > 0.06;
			hand.position.set(side * (3.7 - grip), FLOOR + reach * 1.1, 10.5 - this.near * 10.6 - reach * 0.9);
			hand.rotation.set(reach * 0.22, side * 0.14, 0);
		}
		this.glare.intensity = this.near * 15 * (0.8 + Math.sin(run.seconds * 13) * 0.2);
	}
}

function buildHand(side: number) {
	const kit = new Kit(materials)
		.add('stoneDark', chippedBox(1.25, 1.35, 7, 0.25), { at: [0, 1.6, 4.4], turn: [0.24, 0, 0] })
		.add('glowDanger', chippedBox(0.12, 0.1, 6, 0.03), { at: [side * -0.4, 2.35, 4.4], turn: [0.24, 0, 0] })
		.add('stone', chippedBox(1.9, 0.75, 1.9, 0.2), { at: [0, 0.75, 0.4], turn: [0.12, 0, 0] })
		.add('glowDanger', chippedBox(1.2, 0.08, 0.12, 0.02), { at: [0, 1.16, 0.2] });
	for (const x of [-0.68, 0, 0.68]) {
		kit.add('stoneDark', chippedBox(0.5, 0.5, 1.3, 0.12), { at: [x * 1.1, 0.72, -1], turn: [-0.2, 0, 0] });
		kit.add('stone', new THREE.CylinderGeometry(0.05, 0.27, 1.15, 5), { at: [x * 1.2, 0.35, -1.85], turn: [-2.1, 0, 0] });
	}
	return kit.build();
}
