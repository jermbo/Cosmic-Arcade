/** Small bits that fly and fall: sparks, dust, leaves and coins. */
import * as THREE from 'three';

interface Bit {
	place: THREE.Vector3;
	speed: THREE.Vector3;
	spin: number;
	size: number;
	life: number;
	fade: number;
	pull: number;
}

export interface BurstLook {
	color: string;
	count: number;
	size: number;
	speed: number;
	/** How hard it falls. A negative number rises. */
	pull: number;
	seconds: number;
	up?: number;
}

export const BURSTS = {
	sparks: { color: '#ffb45e', count: 16, size: 0.022, speed: 2.4, pull: 5, seconds: 0.55, up: 0.8 },
	bigSparks: { color: '#ffd28a', count: 34, size: 0.03, speed: 3.6, pull: 5, seconds: 0.8, up: 1 },
	dust: { color: '#77736a', count: 26, size: 0.05, speed: 1.1, pull: 0.6, seconds: 1.3, up: 0.7 },
	embers: { color: '#ffb45e', count: 26, size: 0.016, speed: 0.6, pull: -0.7, seconds: 1.8, up: 0.4 },
	cold: { color: '#8fd6d8', count: 22, size: 0.02, speed: 1.6, pull: -0.3, seconds: 1.0 },
	coins: { color: '#f0b850', count: 18, size: 0.024, speed: 1.5, pull: 5.5, seconds: 0.95, up: 1.5 },
} as const satisfies Record<string, BurstLook>;

const MOST = 140;

export class Bursts {
	readonly mesh: THREE.InstancedMesh;
	private readonly bits: Bit[] = [];
	private next = 0;

	constructor() {
		this.mesh = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1), new THREE.MeshBasicMaterial({ fog: false }), MOST);
		this.mesh.frustumCulled = false;
		const hidden = new THREE.Matrix4().makeScale(0, 0, 0);
		for (let index = 0; index < MOST; index++) {
			this.bits.push({ place: new THREE.Vector3(), speed: new THREE.Vector3(), spin: 0, size: 0, life: 0, fade: 1, pull: 0 });
			this.mesh.setMatrixAt(index, hidden);
			this.mesh.setColorAt(index, new THREE.Color());
		}
	}

	get isBusy() {
		return this.bits.some((bit) => bit.life > 0);
	}

	throw(from: THREE.Vector3, { color, count, size, speed, pull, seconds, up = 0 }: BurstLook) {
		const tone = new THREE.Color(color);
		const around = () => Math.random() * 2 - 1;
		for (let made = 0; made < count; made++) {
			const index = this.next;
			this.next = (this.next + 1) % MOST;
			const bit = this.bits[index];
			bit.place.copy(from).add(new THREE.Vector3(around(), around(), around()).multiplyScalar(0.05));
			bit.speed.set(around(), around() + up, around()).multiplyScalar(speed * (0.5 + Math.random() * 0.7));
			Object.assign(bit, { spin: around() * 9, size: size * (0.6 + Math.random() * 0.8), life: 1, fade: 1 / (seconds * (0.7 + Math.random() * 0.6)), pull });
			this.mesh.setColorAt(index, tone.clone().multiplyScalar(0.8 + Math.random() * 0.7));
		}
		this.mesh.instanceColor!.needsUpdate = true;
	}

	update(seconds: number) {
		if (!this.isBusy) return;
		const pose = new THREE.Object3D();
		this.bits.forEach((bit, index) => {
			if (bit.life <= 0) return;
			bit.life -= bit.fade * seconds;
			bit.speed.y -= bit.pull * seconds;
			bit.place.addScaledVector(bit.speed, seconds);
			pose.position.copy(bit.place);
			pose.rotation.set(bit.spin * bit.life, bit.spin, bit.spin * bit.life * 0.6);
			pose.scale.setScalar(Math.max(0, bit.size * Math.min(1, bit.life * 2.5)));
			pose.updateMatrix();
			this.mesh.setMatrixAt(index, pose.matrix);
		});
		this.mesh.instanceMatrix.needsUpdate = true;
	}
}
