/** The lantern: the star of the game. It swings, it flickers, and it is the light you see by. */
import * as THREE from 'three';
import { createKit, type Paint } from '../sculpt/kit.ts';
import { limb, loft } from '../sculpt/shapes.ts';
import type { Materials } from './materials.ts';

export const FLAME_COLOR = '#ffbc7e';

/** Never regular: three slow waves and a quick one. Stays near 1. */
export function flicker(time: number, offset = 0): number {
	const at = time + offset * 17.3;
	return 1 + Math.sin(at * 2.1) * 0.03 + Math.sin(at * 5.3 + 1.7) * 0.035 + Math.sin(at * 11.7 + 0.6) * 0.025 + Math.sin(at * 23.1) * 0.012;
}

/** The frame is too close to its own flame for real light, so its light is painted on. */
const warmInside: Paint = (color, middle, normal) => {
	const towardFlame = new THREE.Vector3(0, -0.02, 0).sub(middle).normalize().dot(normal);
	const lit = 0.16 + Math.max(0, towardFlame) * 1.3 + Math.max(0, normal.y) * 0.05;
	color.multiplyScalar(lit);
};

export interface Lantern {
	/** Hangs from its ring, at the origin of this object. */
	object: THREE.Group;
	/** `lean` pushes the flame away from you, as a draught does. */
	burn(strength: number, time: number, lean?: number): void;
}

export function createLantern(materials: Materials): Lantern {
	const object = new THREE.Group();
	const body = new THREE.Group();
	body.position.y = -0.235;
	body.add(buildFrame(materials));
	const flame = buildFlame();
	const halo = buildHalo();
	body.add(flame, halo);
	object.add(body);

	return {
		object,
		burn(strength, time, lean = 0) {
			const life = flicker(time);
			flame.scale.set(0.65 + strength * 0.2, (0.4 + strength * 0.45) * life, 0.65 + strength * 0.2);
			flame.rotation.set(-lean * (0.75 + Math.sin(time * 9) * 0.12), lean ? 0 : time * 0.7, Math.sin(time * 3.1) * 0.05);
			halo.material.opacity = Math.min(1, 0.42 * strength * life);
		},
	};
}

function buildFrame(materials: Materials): THREE.Group {
	const kit = createKit(materials, 5);
	const iron = { color: '#9a7b56', vary: 0.12, paint: warmInside };
	kit.add('unlit', loft([{ y: -0.135, rx: 0.07 }, { y: -0.12, rx: 0.088 }, { y: -0.105, rx: 0.088 }, { y: -0.095, rx: 0.07 }], { sides: 6 }), iron);
	for (let side = 0; side < 6; side++) {
		const angle = (side / 6) * Math.PI * 2;
		const [x, z] = [Math.sin(angle) * 0.074, Math.cos(angle) * 0.074];
		kit.add('unlit', limb([[x, -0.1, z], [x, 0.09, z]], [0.006], { sides: 4, steps: 1 }), iron);
	}
	kit.add('unlit', loft([{ y: 0.085, rx: 0.07 }, { y: 0.093, rx: 0.096 }, { y: 0.105, rx: 0.09 }, { y: 0.15, rx: 0.042 }, { y: 0.158, rx: 0.05 }, { y: 0.185, rx: 0.02 }], { sides: 6 }), iron);
	kit.add('unlit', limb([[-0.022, 0.18, 0], [-0.028, 0.21, 0], [0, 0.238, 0], [0.028, 0.21, 0], [0.022, 0.18, 0]], [0.005], { sides: 5, steps: 10 }), iron);
	kit.add('unlit', loft([{ y: -0.096, rx: 0.03 }, { y: -0.062, rx: 0.026 }], { sides: 8 }), { color: '#d9a860', vary: 0.05 });
	return kit.finish();
}

function buildFlame(): THREE.Mesh {
	const shape = loft([{ y: -0.05, rx: 0.008 }, { y: -0.03, rx: 0.018 }, { y: 0, rx: 0.013 }, { y: 0.045, rx: 0.002 }], { sides: 6 });
	return new THREE.Mesh(shape, new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffc879').multiplyScalar(2.8), fog: false }));
}

/** The flame of a candle. */
export function buildSmallFlame(): THREE.Mesh {
	const shape = loft([{ y: 0, rx: 0.006 }, { y: 0.02, rx: 0.013 }, { y: 0.07, rx: 0.0015 }], { sides: 6 });
	return new THREE.Mesh(shape, new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffc879').multiplyScalar(3), fog: false }));
}

/** A soft ball of light round a flame. */
export function buildHalo(size = 0.62): THREE.Sprite {
	const canvas = document.createElement('canvas');
	canvas.width = canvas.height = 128;
	const pen = canvas.getContext('2d')!;
	const fade = pen.createRadialGradient(64, 64, 0, 64, 64, 64);
	fade.addColorStop(0, 'rgba(255, 190, 110, 0.9)');
	fade.addColorStop(0.18, 'rgba(255, 150, 70, 0.34)');
	fade.addColorStop(0.5, 'rgba(255, 120, 50, 0.08)');
	fade.addColorStop(1, 'rgba(255, 110, 40, 0)');
	pen.fillStyle = fade;
	pen.fillRect(0, 0, 128, 128);
	const material = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(canvas), blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
	const halo = new THREE.Sprite(material);
	halo.scale.setScalar(size);
	return halo;
}
