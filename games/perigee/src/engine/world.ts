/** What both worlds are made of. Each world adds its own path, hero, scenery and chaser. */
import * as THREE from 'three';
import type { Outfit } from '../core/gear.ts';
import type { PowerId, Run, RunEvent, Slot } from '../core/types.ts';
import { TRACK } from '../core/tuning.ts';
import { Auras, createPowerView, placePower, Shards, Sparks, Streaks } from './effects.ts';
import { shared } from './materials.ts';
import { addLight, type LightPlan, Rig, SteadyShadow } from './rig.ts';
import { placeAt, Views } from './views.ts';
import { type TintUniforms, type ZoneLook, ZoneMixer } from './zone-look.ts';

export interface World {
	readonly scene: THREE.Scene;
	readonly rig: Rig;
	readonly exposure: number;
	readonly glow: number;
	wear(outfit: Outfit): void;
	/** Clears what the last run left on the track. */
	reset(): void;
	update(run: Run, seconds: number): void;
	react(event: RunEvent, run: Run): void;
}

export interface WorldPlan<Tint extends string> {
	looks: readonly ZoneLook<Tint>[];
	tints: TintUniforms<Tint>;
	sky: THREE.Object3D;
	fogAmount: number;
	/** Meters of scenery in one slot. */
	slotMeters: number;
	key: LightPlan;
	/** A soft light from the camera, so the near side of things is never black. */
	fill: LightPlan;
	aroundPower: number;
	shardColor: string;
	buildScenery: (kind: SceneryKind) => THREE.Object3D;
}

export type SceneryKind = `${0 | 1 | 2}-${0 | 1}`;
const SCENERY: readonly SceneryKind[] = ['0-0', '0-1', '1-0', '1-1', '2-0', '2-1'];
const POWER_IDS: readonly PowerId[] = ['magnet', 'shield', 'surge'];

export class WorldParts<Tint extends string> {
	readonly scene = new THREE.Scene();
	readonly rig: Rig;
	readonly sparks: Sparks;
	private readonly sky: THREE.Object3D;
	private readonly mixer: ZoneMixer<Tint>;
	private readonly shadow: SteadyShadow;
	private readonly shards: Shards;
	private readonly streaks: Streaks;
	private readonly auras: Auras;
	private readonly scenery: Views<Slot, SceneryKind>;
	private readonly powers: Views<Run['pickups'][number], PowerId>;

	constructor(plan: WorldPlan<Tint>) {
		const fog = new THREE.FogExp2(plan.looks[0].fog, plan.fogAmount);
		this.scene.fog = fog;
		this.rig = new Rig(this.scene);
		this.sky = plan.sky;
		const around = new THREE.HemisphereLight('#fff', '#fff', plan.aroundPower);
		this.scene.add(this.sky, around);
		const key = addLight(this.rig, plan.key);
		this.shadow = new SteadyShadow(key);
		addLight(this.rig, plan.fill);
		this.mixer = new ZoneMixer(plan.looks, { fog, key, around, tints: plan.tints });
		this.shards = new Shards(this.scene, plan.shardColor);
		this.sparks = new Sparks(this.scene);
		this.streaks = new Streaks(this.rig, plan.shardColor);
		this.auras = new Auras(this.rig);
		this.scenery = new Views(this.scene, plan.buildScenery, (slot) => `${slot.zone}-${slot.variant}` as SceneryKind, (view, slot) => placeAt(view, slot.leg, slot.at));
		this.powers = new Views(this.scene, createPowerView, (pickup) => pickup.kind as PowerId, placePower);
		this.scenery.prepare(SCENERY, Math.ceil((TRACK.viewAhead + TRACK.keepBehind) / plan.slotMeters / 2) + 1);
		this.powers.prepare(POWER_IDS, 2);
	}

	reset() {
		this.scenery.clear();
		this.powers.clear();
	}

	update(run: Run, seconds: number) {
		shared.uTime.value = run.seconds;
		this.rig.follow(run);
		this.shadow.follow(this.rig.root);
		this.sky.position.copy(this.rig.root.position);
		this.mixer.show(run.at);
		this.shards.show(run);
		this.powers.show(run.pickups.filter((pickup) => pickup.kind !== 'shard'), run);
		this.scenery.show(run.slots, run);
		this.sparks.move(seconds);
		this.streaks.move(run, seconds);
		this.auras.show(run);
	}
}

/** Random numbers for scenery that must look the same each time. */
export function createSceneryRandom(seed: number) {
	let state = seed * 131 + 29;
	return () => {
		state = (state * 16807) % 2147483647;
		return state / 2147483647;
	};
}
