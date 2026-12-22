/** Shards, sparks, speed streaks, and what a power-up looks like on the hero. */
import * as THREE from 'three';
import { hasPower } from '../core/powers.ts';
import { trackPoint } from '../core/track.ts';
import type { Pickup, PowerId, Run } from '../core/types.ts';
import { FLOOR, type Rig } from './rig.ts';
import { placeAt } from './views.ts';

const MOST_SHARDS = 90;
const MOST_SPARKS = 110;
const STREAKS = 44;

export const POWER_COLORS: Record<PowerId, string> = { magnet: '#ff5d8f', shield: '#6fb6ff', surge: '#b7ff5a' };

export class Shards {
	private readonly mesh: THREE.InstancedMesh;
	private readonly stand = new THREE.Object3D();

	constructor(scene: THREE.Scene, color: string) {
		const material = new THREE.MeshStandardMaterial({ color: '#111', emissive: color, emissiveIntensity: 1.25, roughness: 0.2, flatShading: true });
		this.mesh = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.27).scale(0.62, 1.25, 0.62), material, MOST_SHARDS);
		this.mesh.frustumCulled = false;
		scene.add(this.mesh);
	}

	show(run: Run) {
		const visible = run.pickups.filter((pickup) => pickup.kind === 'shard' && !pickup.isTaken).slice(0, MOST_SHARDS);
		visible.forEach((pickup, index) => {
			placeAt(this.stand, pickup.leg, pickup.at, pickup.across, pickup.height, pickup.side);
			this.stand.rotateY(run.seconds * 3 + pickup.at * 0.3);
			this.stand.updateMatrix();
			this.mesh.setMatrixAt(index, this.stand.matrix);
		});
		this.mesh.count = visible.length;
		this.mesh.instanceMatrix.needsUpdate = true;
	}
}

interface Spark {
	place: THREE.Vector3;
	speed: THREE.Vector3;
	tone: THREE.Color;
	life: number;
	age: number;
}

export class Sparks {
	private readonly mesh: THREE.InstancedMesh;
	private readonly stand = new THREE.Object3D();
	private live: Spark[] = [];

	constructor(scene: THREE.Scene) {
		this.mesh = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.09), new THREE.MeshBasicMaterial(), MOST_SPARKS);
		this.mesh.setColorAt(0, new THREE.Color());
		this.mesh.count = 0;
		this.mesh.frustumCulled = false;
		scene.add(this.mesh);
	}

	/** A burst at the runner. `ahead` and `height` move it. */
	burst(run: Run, color: string, count: number, force: number, { ahead = 1, height = 1 } = {}) {
		const spot = trackPoint(run.leg, run.at + ahead, run.across, Math.max(0, run.height) + height, run.side);
		const tone = new THREE.Color(color).multiplyScalar(1.8);
		for (let index = 0; index < count; index++) {
			const speed = new THREE.Vector3().randomDirection().multiplyScalar(force * (0.4 + Math.random()));
			this.live.push({ place: new THREE.Vector3(spot.x, spot.y, spot.z), speed, tone, life: 0.45 + Math.random() * 0.35, age: 0 });
		}
		this.live = this.live.slice(-MOST_SPARKS);
	}

	move(seconds: number) {
		for (const spark of this.live) spark.age += seconds;
		this.live = this.live.filter((spark) => spark.age < spark.life);
		this.live.forEach((spark, index) => {
			spark.place.addScaledVector(spark.speed, seconds);
			this.stand.position.copy(spark.place);
			this.stand.scale.setScalar(1 - spark.age / spark.life);
			this.stand.updateMatrix();
			this.mesh.setMatrixAt(index, this.stand.matrix);
			this.mesh.setColorAt(index, spark.tone);
		});
		this.mesh.count = this.live.length;
		this.mesh.instanceMatrix.needsUpdate = true;
		if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
	}
}

/** Thin lines that rush past. They grow with speed, and a surge makes them bright. */
export class Streaks {
	private readonly mesh: THREE.InstancedMesh;
	private readonly material: THREE.MeshBasicMaterial;
	private readonly lines: { x: number; y: number; z: number }[];
	private readonly stand = new THREE.Object3D();
	private strength = 0;

	constructor(rig: Rig, color: string) {
		this.material = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
		this.mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.025, 0.025, 1), this.material, STREAKS);
		this.mesh.frustumCulled = false;
		this.lines = Array.from({ length: STREAKS }, () => {
			const angle = Math.random() * Math.PI;
			const reach = 5.5 + Math.random() * 7;
			return { x: Math.cos(angle) * reach, y: FLOOR + 0.5 + Math.sin(angle) * reach, z: -Math.random() * 70 };
		});
		rig.root.add(this.mesh);
	}

	move(run: Run, seconds: number) {
		const wanted = hasPower(run, 'surge') ? 0.75 : Math.max(0, (run.speed - 33) / 15) * 0.22;
		this.strength += (wanted - this.strength) * (1 - Math.exp(-5 * seconds));
		this.material.opacity = this.strength;
		this.mesh.visible = this.strength > 0.01;
		if (!this.mesh.visible) return;
		this.lines.forEach((line, index) => {
			line.z += run.speed * 1.4 * seconds;
			if (line.z > 8) line.z -= 78;
			this.stand.position.set(line.x, line.y, line.z);
			this.stand.scale.z = 1.5 + run.speed * 0.06;
			this.stand.updateMatrix();
			this.mesh.setMatrixAt(index, this.stand.matrix);
		});
		this.mesh.instanceMatrix.needsUpdate = true;
	}
}

/** The bubble, the pull ring and the flare around the hero. */
export class Auras {
	private readonly bubble: THREE.Mesh;
	private readonly pull: THREE.Mesh;
	private readonly flare: THREE.Mesh;

	constructor(rig: Rig) {
		const light = (color: string, opacity: number) =>
			new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });
		this.bubble = new THREE.Mesh(new THREE.IcosahedronGeometry(1.2, 4), light(POWER_COLORS.shield, 0.1));
		this.pull = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.03, 6, 40), light(POWER_COLORS.magnet, 0.9));
		this.flare = new THREE.Mesh(new THREE.ConeGeometry(0.42, 5, 18, 1, true).rotateX(-Math.PI / 2).translate(0, 0, 1.6), light(POWER_COLORS.surge, 0.2));
		for (const aura of [this.bubble, this.pull, this.flare]) {
			aura.position.y = 1.05;
			aura.visible = false;
			rig.hero.add(aura);
		}
	}

	show(run: Run) {
		this.bubble.visible = hasPower(run, 'shield');
		this.bubble.scale.setScalar(1 + Math.sin(run.seconds * 4) * 0.03);
		this.pull.visible = run.powers.magnet > 1.5 || (hasPower(run, 'magnet') && Math.sin(run.seconds * 24) > 0);
		this.pull.rotation.set(Math.PI / 2 + Math.sin(run.seconds * 5) * 0.3, Math.cos(run.seconds * 4) * 0.3, 0);
		this.flare.visible = hasPower(run, 'surge');
		this.flare.scale.set(1, 1, 1 + Math.sin(run.seconds * 40) * 0.12);
	}
}

/** The power-ups that wait on the path: a sign inside a ring of light. */
export function createPowerView(power: PowerId): THREE.Object3D {
	const glow = new THREE.MeshStandardMaterial({ color: '#111', emissive: POWER_COLORS[power], emissiveIntensity: 1.6, flatShading: true });
	const view = new THREE.Group();
	const spinner = new THREE.Group();
	spinner.name = 'spinner';
	spinner.add(...powerSigns[power]().map((shape) => new THREE.Mesh(shape, glow)));
	view.add(spinner, new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.045, 6, 32), glow));
	return view;
}

const powerSigns: Record<PowerId, () => THREE.BufferGeometry[]> = {
	magnet: () => [
		new THREE.TorusGeometry(0.28, 0.1, 6, 14, Math.PI).rotateZ(Math.PI),
		new THREE.BoxGeometry(0.2, 0.26, 0.2).translate(-0.28, 0.13, 0),
		new THREE.BoxGeometry(0.2, 0.26, 0.2).translate(0.28, 0.13, 0),
	],
	shield: () => [new THREE.CylinderGeometry(0.4, 0.06, 0.62, 6).scale(1, 1, 0.4)],
	surge: () => [-0.2, 0.16].map((height) => new THREE.ConeGeometry(0.36, 0.36, 4).translate(0, height, 0)),
};

export function placePower(view: THREE.Object3D, pickup: Pickup, run: Run) {
	placeAt(view, pickup.leg, pickup.at, pickup.across, pickup.height + Math.sin(run.seconds * 3) * 0.12, pickup.side);
	view.visible = !pickup.isTaken;
	view.getObjectByName('spinner')?.rotation.set(0, run.seconds * 2.4, 0);
}
