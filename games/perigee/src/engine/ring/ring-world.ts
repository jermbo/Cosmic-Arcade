/** THE RING: a light board, the ice around a giant planet, and a sunrise that wants to catch you. */
import * as THREE from 'three';
import type { Outfit } from '../../core/gear.ts';
import { hasPower } from '../../core/powers.ts';
import { PATH_HALF, TRACK } from '../../core/tuning.ts';
import type { Hazard, Run, RunEvent, Span } from '../../core/types.ts';
import { Figure, type Pose } from '../figure.ts';
import { shared } from '../materials.ts';
import * as poses from '../poses.ts';
import { addLight } from '../rig.ts';
import { placeHazard, Views } from '../views.ts';
import { type World, WorldParts } from '../world.ts';
import { LightBoard } from './board.ts';
import { buildHazard, hazardKind, RING_HAZARDS, type RingHazard } from './hazards.ts';
import { createRingSky, looks, materials, sunEdge, tints } from './look.ts';
import { buildScenery } from './scenery.ts';

const FAR_END = 300;
/** Where the light waits when the sunrise is far behind, in meters behind the hero. */
const SUN_REST = 5.2;

export class RingWorld implements World {
	readonly exposure = 1.05;
	readonly glow = 0.42;
	private readonly parts = new WorldParts({
		looks, tints, buildScenery,
		sky: createRingSky(),
		fogAmount: 0.0046,
		slotMeters: TRACK.slotMeters.ring,
		key: { color: '#fff', power: 2.5, from: [-13, 17, -26], castsShadow: true },
		fill: { color: '#c9e2ee', power: 1.6, from: [4, 9, 14] },
		aroundPower: 1.25,
		shardColor: '#27d3ff',
	});
	private readonly sunrise = addLight(this.parts.rig, { color: '#ff9a4a', power: 0, from: [2, 5, 16] });
	private readonly field = createField();
	private readonly spans: Views<Span, 'path'>;
	private readonly hazards: Views<Hazard, RingHazard>;
	private readonly figure = new Figure();
	private readonly board = new LightBoard();
	private readonly rider = new THREE.Group();
	private heat = 0;

	constructor() {
		const { scene, rig } = this.parts;
		scene.add(this.field);
		this.spans = new Views(scene, createPath, () => 'path', (slab, span, run) => {
			slab.position.z = -span.at;
			slab.scale.z = Math.max(0.1, Math.min(span.end, run.at + FAR_END) - span.at);
		});
		this.hazards = new Views(scene, buildHazard, hazardKind, placeHazard);
		this.hazards.prepare(RING_HAZARDS, 8);
		this.figure.root.scale.setScalar(1.12);
		this.figure.root.position.y = 0.25;
		this.rider.add(this.figure.root, this.board.root);
		rig.hero.add(this.rider);
	}

	get scene() { return this.parts.scene; }
	get rig() { return this.parts.rig; }

	wear({ suit, board }: Outfit) {
		this.figure.wear(suit);
		this.board.wear(board);
	}

	reset() {
		this.parts.reset();
		this.spans.clear();
		this.hazards.clear();
		this.heat = 0;
	}

	update(run: Run, seconds: number) {
		// Long, slow curves to both sides.
		shared.uBend.value.x = Math.sin(run.at * 0.0042) * 0.00034 + Math.sin(run.at * 0.0017 + 1) * 0.0002;
		this.parts.update(run, seconds);
		this.field.position.set(0, -1.5, -run.at - 420);
		this.spans.show(run.spans, run);
		this.hazards.show(run.hazards, run);
		this.moveRider(run, seconds);
		this.moveSunrise(run, seconds);
	}

	react(event: RunEvent, run: Run) {
		const { sparks } = this.parts;
		if (event.type === 'shard') sparks.burst(run, '#8ff3ff', 4, 5);
		if (event.type === 'hit') sparks.burst(run, '#ffb36b', 30, 9);
		if (event.type === 'smash') sparks.burst(run, '#d9f4ff', 26, 12, { ahead: 3 });
		if (event.type === 'land') sparks.burst(run, '#d9f4ff', 9, 4, { height: 0.1 });
		if (event.type === 'power') sparks.burst(run, '#ffffff', 24, 7);
	}

	private moveRider(run: Run, seconds: number) {
		if (run.isGrinding) this.parts.sparks.burst(run, '#9ff2ff', 1, 4, { ahead: -0.6, height: 0.1 });
		this.figure.pose(poseOf(run), seconds, 14);
		this.figure.waveScarf(run);
		const lean = 1 - Math.exp(-12 * seconds);
		const nose = run.isGrounded ? (run.height > 0 && !run.isGrinding ? 0.3 : 0) : run.climbSpeed * 0.018;
		const { rotation } = this.rider;
		rotation.x += (nose - rotation.x) * lean;
		rotation.y += (-run.acrossSpeed * 0.022 - rotation.y) * lean;
		rotation.z += (-run.acrossSpeed * 0.026 - rotation.z) * lean;
		this.rider.position.y = Math.sin(run.seconds * 4) * 0.03;
		this.board.showWake(run.isGrounded);
	}

	private moveSunrise(run: Run, seconds: number) {
		const wanted = run.endReason === 'caught' ? 9 : run.danger;
		this.heat += (wanted - this.heat) * (1 - Math.exp(-(wanted > 1 ? 0.7 : 2.5) * seconds));
		sunEdge.value = -run.at + SUN_REST - this.heat * 11;
		this.sunrise.intensity = Math.min(this.heat, 1.6) * 3.4;
	}
}

function poseOf(run: Run): Pose {
	if (run.isFalling) return poses.falling(run.seconds);
	if (hasPower(run, 'surge') || run.slideLeft > 0) return poses.surfTuck;
	if (run.isGrinding) return poses.surfGrind(run.seconds);
	return run.isGrounded ? poses.surfing(run.seconds, run.acrossSpeed) : poses.surfAir;
}

/** The wide ring on both sides of the path. */
function createField() {
	const field = new THREE.Mesh(new THREE.PlaneGeometry(1500, 900, 1, 90).rotateX(-Math.PI / 2), materials.field);
	field.frustumCulled = false;
	return field;
}

/** A stretch of path, 1 meter long. It is stretched to the length of its span. */
function createPath() {
	const slab = new THREE.Mesh(new THREE.BoxGeometry(PATH_HALF * 2, 1.3, 1, 1, 1, 70).translate(0, -0.65, -0.5), materials.path);
	slab.receiveShadow = true;
	slab.frustumCulled = false;
	return slab;
}
