/** THE TEMPLE: a stolen relic, bridges over open space, gates that turn gravity over, and a guardian made of stone. */
import * as THREE from 'three';
import type { Outfit, Relic } from '../../core/gear.ts';
import { hasPower } from '../../core/powers.ts';
import { TRACK } from '../../core/tuning.ts';
import type { Corner, Gate, Hazard, Run, RunEvent, Turn } from '../../core/types.ts';
import { Figure, type Pose } from '../figure.ts';
import { shared } from '../materials.ts';
import * as poses from '../poses.ts';
import { placeAt, placeHazard, Views } from '../views.ts';
import { type World, WorldParts } from '../world.ts';
import { Bridge, createCorner, createGate } from './bridge.ts';
import { Guardian } from './guardian.ts';
import { buildHazard, TEMPLE_HAZARDS, type TempleHazard } from './hazards.ts';
import { createTempleSky, looks, tints } from './look.ts';
import { buildScenery } from './scenery.ts';

/** How far the legs swing for each meter. */
const STRIDE = 0.42;

export class TempleWorld implements World {
	readonly exposure = 0.95;
	readonly glow = 0.4;
	private readonly parts = new WorldParts({
		looks, tints, buildScenery,
		sky: createTempleSky(),
		fogAmount: 0.0078,
		slotMeters: TRACK.slotMeters.temple,
		key: { color: '#fff', power: 2.9, from: [11, 20, -16], castsShadow: true },
		fill: { color: '#cfe6da', power: 1.2, from: [-5, 8, 14] },
		aroundPower: 1.35,
		shardColor: '#ff9d14',
	});
	private readonly bridge = new Bridge(this.parts.scene);
	private readonly guardian = new Guardian(this.parts.rig);
	private readonly hazards: Views<Hazard, TempleHazard>;
	private readonly gates: Views<Gate, 'gate'>;
	private readonly corners: Views<Corner, Turn>;
	private readonly figure = new Figure();
	private readonly relic = new THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>(
		relicShapes.gem(),
		new THREE.MeshStandardMaterial({ color: '#111', emissiveIntensity: 1.7, flatShading: true }),
	);
	private stride = 0;

	constructor() {
		const { scene, rig } = this.parts;
		this.hazards = new Views(scene, buildHazard, (hazard) => hazard.kind as TempleHazard, placeHazard);
		this.gates = new Views(scene, createGate, () => 'gate', (view, gate) => placeAt(view, gate.leg, gate.at, 0, 0, gate.side));
		this.corners = new Views(scene, createCorner, (corner) => corner.turn, (view, corner) => placeAt(view, corner.leg, corner.at));
		this.hazards.prepare(TEMPLE_HAZARDS, 12);
		this.gates.prepare(['gate'], 2);
		this.corners.prepare(['left', 'right'], 2);
		this.figure.root.scale.setScalar(1.16);
		this.relic.position.set(0, 0.38, 0.36);
		this.figure.joints.spine.add(this.relic);
		rig.hero.add(this.figure.root);
	}

	get scene() { return this.parts.scene; }
	get rig() { return this.parts.rig; }

	wear({ suit, relic }: Outfit) {
		this.figure.wear(suit);
		this.relic.geometry.dispose();
		this.relic.geometry = relicShapes[relic.shape]();
		this.relic.material.emissive.set(relic.glow);
	}

	reset() {
		this.parts.reset();
		for (const views of [this.hazards, this.gates, this.corners]) views.clear();
		this.guardian.reset();
	}

	update(run: Run, seconds: number) {
		shared.uBend.value.x = 0;
		this.parts.update(run, seconds);
		this.bridge.show(run);
		this.hazards.show(run.hazards, run);
		this.gates.show(run.gates, run);
		this.corners.show(run.corners, run);
		this.guardian.move(run, seconds);
		this.moveRunner(run, seconds);
	}

	react(event: RunEvent, run: Run) {
		const { sparks } = this.parts;
		if (event.type === 'shard') sparks.burst(run, '#ffd27a', 4, 5);
		if (event.type === 'hit') sparks.burst(run, '#ff8a5c', 30, 9);
		if (event.type === 'smash') sparks.burst(run, '#e8d2ac', 26, 12, { ahead: 3 });
		if (event.type === 'flip') sparks.burst(run, '#6fffd2', 40, 11, { ahead: 1.5, height: 3 });
		if (event.type === 'turn') sparks.burst(run, '#e8d2ac', 14, 5, { ahead: 0, height: 0.1 });
		if (event.type === 'land') sparks.burst(run, '#e8d2ac', 6, 3, { height: 0.1 });
		if (event.type === 'power') sparks.burst(run, '#ffffff', 24, 7);
	}

	private moveRunner(run: Run, seconds: number) {
		this.stride += run.speed * seconds * STRIDE;
		const isRunning = run.isGrounded && run.slideLeft <= 0;
		this.figure.pose(poseOf(run, this.stride), seconds, isRunning ? 30 : 17);
		this.figure.waveScarf(run);
		this.relic.rotation.y = run.seconds * 1.5;
	}
}

function poseOf(run: Run, stride: number): Pose {
	if (run.isFalling) return poses.falling(run.seconds);
	if (hasPower(run, 'surge')) return poses.flying;
	if (run.slideLeft > 0) return poses.sliding;
	return run.isGrounded ? poses.running(stride, run.acrossSpeed) : poses.leaping;
}

const relicShapes: Record<Relic['shape'], () => THREE.BufferGeometry> = {
	gem: () => new THREE.IcosahedronGeometry(0.13, 0),
	cube: () => new THREE.BoxGeometry(0.19, 0.19, 0.19).rotateZ(Math.PI / 4),
	ring: () => new THREE.TorusGeometry(0.13, 0.04, 6, 16),
	star: () => new THREE.OctahedronGeometry(0.2).scale(0.6, 1.1, 0.6),
};
