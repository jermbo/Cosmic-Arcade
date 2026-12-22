/** Carries the hero, the camera and the lights along the track, around corners and through gravity flips. */
import * as THREE from 'three';
import { trackPoint, turnAngle } from '../core/track.ts';
import { HALL_HEIGHT } from '../core/tuning.ts';
import type { Run } from '../core/types.ts';

/** The height of the floor inside the rig. The rig turns around the middle of the hall. */
export const FLOOR = -HALL_HEIGHT / 2;

const UP = new THREE.Vector3(0, 1, 0);

const ease = (share: number) => share * share * (3 - 2 * share);

export class Rig {
	readonly root = new THREE.Group();
	readonly hero = new THREE.Group();

	constructor(scene: THREE.Scene) {
		this.root.rotation.order = 'YXZ';
		this.root.add(this.hero);
		scene.add(this.root);
	}

	follow(run: Run) {
		const spot = trackPoint(run.leg, run.at, run.across, 0, run.side);
		const yaw = run.leg.yaw - turnAngle(run.lastTurn) * (1 - ease(run.turnShare));
		const sideways = run.side ? -run.across : run.across;
		// The hero stays on the right spot while the rest of the rig swings around them.
		this.root.position.set(spot.x - Math.cos(yaw) * sideways, HALL_HEIGHT / 2, spot.z + Math.sin(yaw) * sideways);
		this.root.rotation.y = yaw;
		this.root.rotation.z = Math.PI * (run.flips - 1 + ease(run.flipShare));
		this.hero.position.set(run.across, FLOOR + run.height, 0);
	}
}

export interface LightPlan {
	color: string;
	power: number;
	from: readonly [number, number, number];
	castsShadow?: boolean;
}

/** Moves a light in whole shadow pixels, so the edges of shadows do not crawl while the hero runs. */
export class SteadyShadow {
	private readonly light: THREE.DirectionalLight;
	private readonly home: THREE.Vector3;
	private readonly homeTarget: THREE.Vector3;
	private readonly pixel: number;
	private readonly toLight = new THREE.Matrix4();
	private readonly turn = new THREE.Quaternion();
	private readonly place = new THREE.Vector3();

	constructor(light: THREE.DirectionalLight) {
		this.light = light;
		this.home = light.position.clone();
		this.homeTarget = light.target.position.clone();
		const { left, right } = light.shadow.camera;
		this.pixel = (right - left) / light.shadow.mapSize.width;
	}

	follow(rig: THREE.Object3D) {
		const { light, place, turn, toLight, pixel } = this;
		light.position.copy(this.home);
		light.target.position.copy(this.homeTarget);
		rig.updateMatrixWorld();
		// Where the light is, seen along its own direction.
		light.getWorldPosition(place);
		toLight.lookAt(place, light.target.getWorldPosition(new THREE.Vector3()), UP);
		turn.setFromRotationMatrix(toLight);
		place.applyQuaternion(turn.clone().invert());
		place.set(-(place.x - Math.round(place.x / pixel) * pixel), -(place.y - Math.round(place.y / pixel) * pixel), 0);
		// The same small move, in the space of the rig.
		place.applyQuaternion(turn).applyQuaternion(rig.quaternion.clone().invert());
		light.position.add(place);
		light.target.position.add(place);
	}
}

export function addLight(rig: Rig, { color, power, from, castsShadow = false }: LightPlan): THREE.DirectionalLight {
	const light = new THREE.DirectionalLight(color, power);
	light.position.set(from[0], from[1] + FLOOR, from[2]);
	light.target.position.set(0, FLOOR, -6);
	rig.root.add(light, light.target);
	if (!castsShadow) return light;
	light.castShadow = true;
	light.shadow.mapSize.set(1536, 1536);
	Object.assign(light.shadow.camera, { left: -22, right: 22, top: 30, bottom: -14, near: 1, far: 90 });
	light.shadow.bias = -0.0008;
	light.shadow.normalBias = 0.04;
	return light;
}
