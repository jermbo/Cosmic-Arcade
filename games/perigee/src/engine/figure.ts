/** The hero: a jointed figure in a space suit, posed by angles. Faces -z, away from the camera. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Suit } from '../core/gear.ts';
import type { Run } from '../core/types.ts';

const THIGH = 0.46;
const SHIN = 0.47;
const SOLE = 0.09;
const SCARF_LINKS = 6;

type Paint = 'suit' | 'plate' | 'trim' | 'visor' | 'scarf';
export type JointName =
	| 'body' | 'hips' | 'spine' | 'head'
	| 'hipLeft' | 'hipRight' | 'kneeLeft' | 'kneeRight'
	| 'shoulderLeft' | 'shoulderRight' | 'elbowLeft' | 'elbowRight';
type Angle = number | readonly [number, number, number];
/** Angles for the joints: [x, y, z], or one number for x. `lift` is the height of the hips. */
export type Pose = Partial<Record<JointName, Angle>> & { lift?: number };

export class Figure {
	readonly root = new THREE.Group();
	readonly joints: Record<JointName, THREE.Group>;
	private readonly scarf: THREE.Group[][];
	private readonly angles = new Map<JointName, [number, number, number]>();
	private lift = 0.95;
	private readonly paint: Record<Paint, THREE.MeshStandardMaterial> = {
		suit: new THREE.MeshStandardMaterial({ roughness: 0.62, metalness: 0.12 }),
		plate: new THREE.MeshStandardMaterial({ roughness: 0.42, metalness: 0.04 }),
		trim: new THREE.MeshStandardMaterial({ color: '#000', emissiveIntensity: 2 }),
		visor: new THREE.MeshStandardMaterial({ roughness: 0.1, metalness: 0.85 }),
		scarf: new THREE.MeshStandardMaterial({ roughness: 0.8, side: THREE.DoubleSide }),
	};

	constructor() {
		const body = this.joint(this.root, 0, 0, 0);
		const hips = this.joint(body, 0, this.lift, 0);
		const spine = this.joint(hips, 0, 0.06, 0);
		const head = this.joint(spine, 0, 0.62, 0);
		this.buildTorso(hips, spine);
		this.buildHead(head);
		this.scarf = this.buildScarf(spine);
		const [hipLeft, kneeLeft] = this.buildLeg(hips, -1);
		const [hipRight, kneeRight] = this.buildLeg(hips, 1);
		const [shoulderLeft, elbowLeft] = this.buildArm(spine, -1);
		const [shoulderRight, elbowRight] = this.buildArm(spine, 1);
		this.joints = { body, hips, spine, head, hipLeft, hipRight, kneeLeft, kneeRight, shoulderLeft, shoulderRight, elbowLeft, elbowRight };
		this.root.traverse(weld);
	}

	wear(suit: Suit) {
		this.paint.suit.color.set(suit.suit);
		this.paint.plate.color.set(suit.plate);
		this.paint.trim.emissive.set(suit.trim);
		this.paint.visor.color.set(suit.visor);
		this.paint.scarf.color.set(suit.scarf);
	}

	/** Moves the joints toward a pose. */
	pose(pose: Pose, seconds: number, quickness = 16) {
		const blend = 1 - Math.exp(-quickness * seconds);
		const { lift = standingLift(pose), ...angles } = pose;
		this.lift += (lift - this.lift) * blend;
		this.joints.hips.position.y = this.lift;
		for (const [name, wanted] of Object.entries(angles) as [JointName, Angle][]) {
			const goal = typeof wanted === 'number' ? [wanted, 0, 0] : wanted;
			const now = this.angles.get(name) ?? [0, 0, 0];
			goal.forEach((angle, axis) => { now[axis] += (angle - now[axis]) * blend; });
			this.angles.set(name, now);
			this.joints[name].rotation.set(now[0], now[1], now[2]);
		}
	}

	/** The scarf streams behind. It undoes the lean and turn of the body, so it always points back. */
	waveScarf(run: Run) {
		const { body, spine } = this.joints;
		this.scarf.forEach((links, tail) => {
			links[0].rotation.set(-(body.rotation.x + spine.rotation.x) + 0.12, -(body.rotation.y + spine.rotation.y) + (tail - 0.5) * 0.25, 0, 'YXZ');
			links.slice(1).forEach((link, index) => {
				const wave = run.seconds * 13 - index * 0.95 + tail * 1.7;
				link.rotation.set(Math.sin(wave) * 0.24 + (run.isGrounded ? 0.02 : 0.08), Math.cos(wave * 0.7) * 0.12 + run.acrossSpeed * 0.01, 0);
			});
		});
	}

	private joint(parent: THREE.Object3D, x: number, y: number, z: number) {
		const group = new THREE.Group();
		group.position.set(x, y, z);
		parent.add(group);
		return group;
	}

	private shape(parent: THREE.Object3D, geometry: THREE.BufferGeometry, paint: Paint, x = 0, y = 0, z = 0) {
		const mesh = new THREE.Mesh(geometry, this.paint[paint]);
		mesh.position.set(x, y, z);
		mesh.castShadow = paint !== 'trim';
		parent.add(mesh);
		return mesh;
	}

	private limb(parent: THREE.Object3D, length: number, top: number, bottom: number, paint: Paint) {
		this.shape(parent, new THREE.SphereGeometry(top * 1.05, 14, 10), paint);
		this.shape(parent, new THREE.CylinderGeometry(top, bottom, length, 14), paint, 0, -length / 2);
	}

	private buildTorso(hips: THREE.Object3D, spine: THREE.Object3D) {
		this.shape(hips, new THREE.SphereGeometry(0.17, 16, 12), 'suit').scale.set(1.08, 0.85, 0.85);
		const waist = this.shape(spine, new THREE.CylinderGeometry(0.165, 0.165, 0.24, 18), 'suit', 0, 0.1);
		const chest = this.shape(spine, new THREE.CylinderGeometry(0.235, 0.175, 0.34, 18), 'plate', 0, 0.33);
		const collar = this.shape(spine, new THREE.SphereGeometry(0.235, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), 'plate', 0, 0.5);
		for (const part of [waist, chest, collar]) part.scale.z = 0.68;
		collar.scale.y = 0.35;
		this.shape(spine, new THREE.BoxGeometry(0.24, 0.32, 0.11), 'suit', 0, 0.36, 0.19);
		this.shape(spine, new THREE.BoxGeometry(0.035, 0.24, 0.02), 'trim', 0, 0.36, 0.25);
		this.shape(spine, new THREE.TorusGeometry(0.105, 0.045, 8, 20), 'scarf', 0, 0.57).rotation.x = Math.PI / 2;
	}

	private buildHead(head: THREE.Object3D) {
		this.shape(head, new THREE.CylinderGeometry(0.07, 0.08, 0.1, 12), 'suit', 0, -0.02);
		this.shape(head, new THREE.SphereGeometry(0.155, 24, 18), 'plate', 0, 0.14).scale.set(0.92, 1.08, 1.05);
		this.shape(head, new THREE.SphereGeometry(0.15, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.42), 'visor', 0, 0.14, -0.03).rotation.x = -Math.PI * 0.46;
		const band = this.shape(head, new THREE.TorusGeometry(0.15, 0.011, 6, 28), 'trim', 0, 0.14, 0.02);
		band.rotation.y = Math.PI / 2;
		band.scale.set(1.08, 1.12, 1);
	}

	private buildLeg(hips: THREE.Object3D, side: number) {
		const hip = this.joint(hips, side * 0.105, -0.03, 0);
		this.limb(hip, THIGH, 0.118, 0.086, 'suit');
		this.shape(hip, new THREE.BoxGeometry(0.02, 0.26, 0.05), 'trim', side * 0.106, -0.22, 0);
		const knee = this.joint(hip, 0, -THIGH, 0);
		this.limb(knee, SHIN, 0.088, 0.066, 'plate');
		this.shape(knee, new THREE.CapsuleGeometry(0.068, 0.17, 4, 10), 'plate', 0, -SHIN, -0.06).rotation.x = Math.PI / 2;
		this.shape(knee, new THREE.BoxGeometry(0.09, 0.012, 0.22), 'trim', 0, -SHIN - 0.066, -0.05);
		return [hip, knee];
	}

	private buildArm(spine: THREE.Object3D, side: number) {
		const shoulder = this.joint(spine, side * 0.255, 0.44, 0);
		this.shape(shoulder, new THREE.SphereGeometry(0.1, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.6), 'plate', side * 0.01).rotation.z = side * -0.5;
		this.limb(shoulder, 0.29, 0.078, 0.062, 'suit');
		const elbow = this.joint(shoulder, 0, -0.29, 0);
		this.limb(elbow, 0.26, 0.066, 0.05, 'plate');
		this.shape(elbow, new THREE.SphereGeometry(0.058, 10, 8), 'suit', 0, -0.29, 0);
		return [shoulder, elbow];
	}

	/** Two tails of cloth, each a chain of short links. */
	private buildScarf(spine: THREE.Object3D) {
		return [-1, 1].map((side) => {
			let parent = this.joint(spine, side * 0.06, 0.58, 0.1);
			return Array.from({ length: SCARF_LINKS }, (_, index) => {
				const link = this.joint(parent, 0, 0, index ? 0.15 : 0);
				this.shape(link, new THREE.BoxGeometry(0.12 - index * 0.01, 0.012, 0.16), 'scarf', 0, 0, 0.075);
				parent = link;
				return link;
			});
		});
	}
}

/** Joins the shapes of one joint that share a paint, so the hero costs few draw calls. */
function weld(joint: THREE.Object3D) {
	const meshes = joint.children.filter((child): child is THREE.Mesh<THREE.BufferGeometry, THREE.Material> => child instanceof THREE.Mesh);
	for (const paint of new Set(meshes.map((mesh) => mesh.material))) {
		const same = meshes.filter((mesh) => mesh.material === paint);
		const shapes = same.map((mesh) => {
			mesh.updateMatrix();
			return mesh.geometry.applyMatrix4(mesh.matrix);
		});
		joint.remove(...same);
		const welded = new THREE.Mesh(mergeGeometries(shapes), paint);
		welded.castShadow = same[0].castShadow;
		joint.add(welded);
	}
}

/** How high the hips must be for the lower foot to touch the ground. */
function standingLift(pose: Pose): number {
	const reach = (hip: Angle = 0, knee: Angle = 0) => {
		const [forward, , spread] = typeof hip === 'number' ? [hip, 0, 0] : hip;
		const bend = typeof knee === 'number' ? knee : knee[0];
		return (THIGH * Math.cos(forward) + SHIN * Math.cos(forward + bend)) * Math.cos(spread) + SOLE;
	};
	return Math.max(reach(pose.hipLeft, pose.kneeLeft), reach(pose.hipRight, pose.kneeRight));
}
