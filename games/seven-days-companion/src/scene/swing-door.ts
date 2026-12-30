// A door or a hatch that is on its way open. It turns on its own hinge, so it is not in the large mesh of all doors.
import { Color, Group, InstancedMesh, Matrix4, Vector3 } from 'three';
import type { Material } from 'three';
import { isHatch } from '../engine/doors.ts';
import { geometryOf, rotationOf } from './geometry.ts';

export interface DoorPiece {
	cell: number;
	/** The middle of its cell. */
	place: Vector3;
	color: Color;
}

/** From the middle of the cell. A door turns to the side, and a hatch goes up. */
const HINGE = { door: new Vector3(-0.5, 0, 0), hatch: new Vector3(0, 0.5, -0.5) };
const WIDE_OPEN = 1.75;
const SECONDS = 0.22;

export class SwingDoor {
	readonly group = new Group();
	private readonly leaves: Group[] = [];
	private readonly isHatch: boolean;
	private readonly way: 1 | -1;
	private part = 0;
	isOpen = true;

	/** It opens away from the player, who stands at `from`. */
	constructor(pieces: DoorPiece[], material: Material, from: Vector3) {
		this.isHatch = isHatch(pieces[0].cell);
		const hinge = this.isHatch ? HINGE.hatch : HINGE.door;
		for (const { cell, place, color } of pieces) {
			const cellGroup = new Group();
			cellGroup.position.copy(place);
			cellGroup.quaternion.copy(rotationOf(cell));
			const leaf = new Group();
			leaf.position.copy(hinge);
			const mesh = new InstancedMesh(geometryOf(cell), material, 1);
			mesh.setMatrixAt(0, new Matrix4().makeTranslation(-hinge.x, -hinge.y, -hinge.z));
			mesh.setColorAt(0, color);
			mesh.castShadow = mesh.receiveShadow = true;
			leaf.add(mesh);
			cellGroup.add(leaf);
			this.group.add(cellGroup);
			this.leaves.push(leaf);
		}
		this.group.updateMatrixWorld(true);
		this.way = this.group.children[0].worldToLocal(from.clone()).z > 0 ? 1 : -1;
	}

	/** True when the door is all the way closed, so it can go back in the wall. */
	get isShut(): boolean {
		return !this.isOpen && this.part === 0;
	}

	/** True while it moves. */
	step(seconds: number): boolean {
		const goal = this.isOpen ? 1 : 0;
		if (this.part === goal) return false;
		const by = seconds / SECONDS;
		this.part = this.isOpen ? Math.min(1, this.part + by) : Math.max(0, this.part - by);
		const angle = WIDE_OPEN * this.part * (2 - this.part);
		for (const leaf of this.leaves) {
			if (this.isHatch) leaf.rotation.x = -angle;
			else leaf.rotation.y = angle * this.way;
		}
		return true;
	}

	stop() {
		this.group.removeFromParent();
		this.group.traverse((one) => one instanceof InstancedMesh && one.dispose());
	}
}
