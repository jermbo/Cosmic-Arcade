/** The lantern on its hooked staff. It lags behind when you turn, then swings back. */
import * as THREE from 'three';
import { createKit } from '../sculpt/kit.ts';
import { limb } from '../sculpt/shapes.ts';
import { createLantern, FLAME_COLOR, flicker } from './lantern.ts';
import type { Materials } from './materials.ts';

export interface HeldLantern {
	follow(camera: THREE.PerspectiveCamera, yaw: number, time: number, seconds: number): void;
	/** 0 is nearly out, 1 is full. */
	oil: number;
	/** Pulls the flame to one side, like a draught does. */
	draught: number;
	/** Something stands close to the light. It burns lower, so near things are not washed out. */
	isNear: boolean;
	/** A burst of light that fades by itself. */
	flare(): void;
}

const FADE_FLARE = 2.6;
const HAND_DEPTH = -1.02;

export function holdLantern(scene: THREE.Scene, materials: Materials): HeldLantern {
	const lantern = createLantern(materials);
	const kit = createKit(materials, 9);
	const lit = (color: THREE.Color, middle: THREE.Vector3) => color.multiplyScalar(0.05 + 0.3 / (1 + middle.distanceToSquared(new THREE.Vector3(0, -0.2, 0)) * 22));
	kit.add('unlit', limb(
		[[0.42, -1.5, 0.42], [0.24, -0.5, 0.14], [0.16, 0, 0.02], [0.13, 0.1, 0], [0.07, 0.15, 0], [0.012, 0.1, 0], [-0.012, 0.02, 0], [0.004, -0.006, 0], [0.022, 0.012, 0]],
		[0.022, 0.02, 0.016, 0.013, 0.011, 0.009, 0.007, 0.006, 0.004], { sides: 7, steps: 90 },
	), { color: '#b98a5c', paint: lit });
	const holder = new THREE.Group();
	holder.add(kit.finish(), lantern.object);

	const light = new THREE.PointLight(FLAME_COLOR, 40, 14, 1.8);
	light.castShadow = true;
	light.shadow.mapSize.set(1024, 1024);
	light.shadow.camera.near = 0.15;
	light.shadow.normalBias = 0.035;
	light.shadow.radius = 2.5;
	scene.add(light, holder);

	let swing = 0;
	let swingSpeed = 0;
	let lastYaw = 0;
	let burst = 0;
	let lean = 0;
	let near = 0;
	const held: HeldLantern = {
		oil: 1,
		draught: 0,
		isNear: false,
		flare: () => { burst = 1; },
		follow(camera, yaw, time, seconds) {
			const slice = Math.min(seconds, 0.05);
			// On a narrow screen the lantern comes in from the edge, so you always see all of it.
			const edge = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect * -HAND_DEPTH;
			const hand = new THREE.Vector3(Math.min(0.2 + 0.36 * Math.min(1, camera.aspect / 1.5), edge - 0.13), 0.16, HAND_DEPTH);
			holder.position.copy(camera.localToWorld(hand.clone()));
			holder.rotation.copy(camera.rotation);
			swingSpeed += ((yaw - lastYaw) * 9 - swing * 34 - swingSpeed * 2.1) * slice;
			swing += swingSpeed * slice;
			lastYaw = yaw;
			burst = Math.max(0, burst - seconds * FADE_FLARE * (0.3 + burst));
			lean += (held.draught - lean) * Math.min(1, seconds * 3);
			near += (Number(held.isNear) - near) * Math.min(1, seconds * 3);
			lantern.object.rotation.z = swing * 2.4 + Math.sin(time * 1.1) * 0.025;
			lantern.object.rotation.x = Math.sin(time * 0.83) * 0.02;
			lantern.burn(0.15 + held.oil * 0.85 + burst * 1.6, time, lean);
			light.position.copy(camera.localToWorld(hand.add(new THREE.Vector3(-0.1 + swing * 0.3, -0.12, -0.2))));
			light.intensity = (4 + held.oil ** 0.7 * 42) * (1 - near * 0.76) * flicker(time * (1 + lean)) + burst * (190 - near * 90);
		},
	};
	return held;
}
