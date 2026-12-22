import RAPIER from '@dimforge/rapier3d-compat';
import { CONFIG } from '../config.ts';
import type { BlastSpec, CarId, CarSpec, VehicleKind } from '../config.ts';
import type { FactId, LevelDef } from '../levels/types.ts';
import { lanePlace, makeLanePath } from './lanes.ts';
import type { LanePath, LanePlace } from './lanes.ts';
import { hashText, makeRng } from './rng.ts';
import { Surprise, surpriseWalls } from './surprise.ts';
import type { PropId } from './surprise.ts';
import { rollTraffic } from './traffic.ts';
import type { RolledTraffic, RolledVehicle } from './traffic.ts';

/**
 * The rules of one run, with no drawing and no sound.
 * Each step takes one input and gives the same result for the same inputs,
 * so a replay is only the list of inputs.
 */

export type EntityKind = 'player' | VehicleKind | 'barrel' | 'oil' | 'prop';
/** `laid` is for an oil slick on the road, and for the parts of the big surprise. */
export type EntityState = 'driving' | 'parked' | 'wrecked' | 'laid' | 'gone';
export type Phase = 'aim' | 'approach' | 'crash' | 'done';
export type BlastSource = 'barrel' | 'car' | 'tanker' | 'breaker' | 'surprise' | 'firework';
export type LightColor = 'green' | 'amber' | 'red';

export interface Entity {
	id: number;
	kind: EntityKind;
	state: EntityState;
	body: RAPIER.RigidBody;
	collider: RAPIER.Collider;
	size: [number, number, number];
	mass: number;
	lane: number;
	s: number;
	speed: number;
	/** How this driver drives, next to the speed of the lane. */
	pace: number;
	reckless: boolean;
	/** True when the vehicle catches fire after it is wrecked. */
	fiery: boolean;
	yaw: number;
	/** Where the body is now, and where it was one step before. The view blends the two. */
	pos: Float32Array;
	quat: Float32Array;
	prevPos: Float32Array;
	prevQuat: Float32Array;
	speedBefore: number;
	lastPaid: number;
	lastFx: number;
	fuse: number;
	/** How many steps this wreck is from what the player did. See `links` in the config. */
	link: number;
	exploded: boolean;
	/** A number from 0 to 1 that picks the paint of the vehicle. */
	paint: number;
	/** Which part of the big surprise this is. Only for the kind `prop`. */
	prop?: PropId;
	/** The ice cream van. */
	vip: boolean;
}

export interface StepInput {
	/** Aim offset in degrees, used in the aim phase. */
	aim: number;
	launch: boolean;
	/** Steering in the drive in, from -1 to 1. */
	steer: number;
	/** Aftertouch push on the ground plane, each from -1 to 1. */
	nx: number;
	nz: number;
	breaker: boolean;
	/** The power of the car. */
	power: boolean;
	/** Real time of this step in milliseconds. It is longer than the step in slow motion. */
	realMs: number;
}

export type SimEvent =
	| { type: 'launch' }
	| { type: 'firstHit'; x: number; y: number; z: number }
	| { type: 'wreck'; id: number; x: number; y: number; z: number; money: number; mult: number; bonus: boolean; label: string }
	| { type: 'impact'; x: number; y: number; z: number; force: number; big: boolean; money: number }
	| { type: 'blast'; x: number; y: number; z: number; radius: number; source: BlastSource; money: number; label: string }
	| { type: 'time'; seconds: number }
	| { type: 'breakerReady' }
	| { type: 'powerReady' }
	| { type: 'trap'; kind: 'barrel' | 'oil' }
	| { type: 'hop'; label: string }
	| { type: 'ram' }
	/** The player set off the surprise, and later: it reached the traffic. */
	| { type: 'surprise'; name: string; x: number; z: number; money: number }
	| { type: 'surpriseLands'; x: number; z: number }
	| { type: 'chainBreak'; chain: number }
	| { type: 'end' };

const GROUP_STATIC = 0x0001;
const GROUP_DRIVE = 0x0002;
const GROUP_FREE = 0x0004;
const GROUPS_STATIC = (GROUP_STATIC << 16) | 0xffff;
const GROUPS_DRIVE = (GROUP_DRIVE << 16) | GROUP_STATIC | GROUP_FREE;
/** After the first wreck, traffic also hits other traffic. */
const GROUPS_DRIVE_WILD = (GROUP_DRIVE << 16) | 0xffff;
const GROUPS_FREE = (GROUP_FREE << 16) | 0xffff;

const DEG = Math.PI / 180;
/** Parts of a surprise that drivers see and brake for. Nobody expects a train. */
const STOPS_TRAFFIC = new Set<PropId>(['load', 'canopy', 'blimp']);
const FORCE_EVENT_FLOOR = 6;

interface Contact {
	a: Entity | undefined;
	b: Entity | undefined;
	ground: boolean;
	force: number;
}

export function initPhysics(): Promise<void> {
	return RAPIER.init();
}

export class Sim {
	readonly level: LevelDef;
	readonly entities: Entity[] = [];
	/** The car that the player has now. A hop changes it. */
	player: Entity;
	readonly car: CarSpec;
	readonly lanes: LanePath[];
	events: SimEvent[] = [];

	phase: Phase = 'aim';
	/** Steps since the sim began, with the aim phase. */
	clock = 0;
	/** Seconds since the launch. */
	time = 0;
	aim = 0;
	/** Where the nose of the player car points, in degrees. */
	heading: number;
	/** Where the player car goes, in degrees. It lags the nose, so the car drifts. */
	course: number;
	money = 0;
	chain = 0;
	bestChain = 0;
	chainTimer = 0;
	wrecks = 0;
	bonus = { bus: 0, tanker: 0, barrel: 0 };
	meter = CONFIG.aftertouch.meter;
	aftertouchActive = false;
	/** Crashbreaker blasts in this run. */
	breakerCount = 0;
	/** The Crashbreaker bar, from 0 to 1. It starts empty: the player earns the first blast. */
	breakerCharge = 0;
	/** Uses of the power in this run, and its bar from 0 to 1. It starts full. */
	powerCount = 0;
	powerCharge = 1;
	/** Seconds of the ram that are left. */
	ramLeft = 0;
	/** Real seconds on the clock of the run. */
	timeLeft: number;
	/** Real seconds until the run ends for lack of hits, or -1 when no countdown runs. */
	settleLeft = -1;

	readonly surprise: Surprise;
	/** Counts for the odd jobs. */
	private struck = new Set<number>();
	private tally = { beforeSurprise: 0, vip: 0, hopBus: 0, rammed: 0, slipped: 0, height: 0 };
	/** True during a blast of the surprise. */
	private bySurprise = false;

	private world: RAPIER.World;
	private queue: RAPIER.EventQueue;
	private byCollider = new Map<number, Entity>();
	private groundHandle: number;
	private contacts: Contact[] = [];
	private rng: () => number;
	private lastHitTime = 0;
	/** Real seconds since the last hit, and the time of the hit that it counts from. */
	private quiet = 0;
	private quietFrom = 0;
	private timeAdded = 0;
	private clockHold = 0;
	private overtime = 0;
	private approachSpeed = 0;
	private turn = 0;
	/** Time at which the drive in, or the drive after a hop, began. */
	private driveStart = 0;
	private hadFirstHit = false;
	/** The last direction of the push, on the ground. */
	private aimX = 0;
	private aimZ = 0;
	private traps: Entity[] = [];
	private trapWait = 0;
	private oils: { e: Entity; left: number }[] = [];
	private inBreakerBlast = false;
	/** The link that a wreck gets now. */
	private link = 0;
	private traffic: RolledTraffic;
	/** For each lane: the vehicles that wait outside, and the seconds until the next one drives in. */
	private waiting: { line: Entity[]; reserve: Entity[]; wait: number; gap: number }[] = [];
	private place: LanePlace = { x: 0, z: 0, dx: 0, dz: 1 };

	constructor(level: LevelDef, seed: number, car: CarId = 'boomer') {
		this.level = level;
		this.car = CONFIG.cars[car];
		this.timeLeft = level.timeLimit;
		this.rng = makeRng((hashText(level.id) + seed) >>> 0);
		this.world = new RAPIER.World({ x: 0, y: CONFIG.physics.gravity, z: 0 });
		this.world.timestep = CONFIG.physics.step;
		this.queue = new RAPIER.EventQueue(true);
		this.heading = level.launch.heading;
		this.course = this.heading;

		const ground = this.world.createCollider(
			RAPIER.ColliderDesc.cuboid(500, 1, 500).setTranslation(0, -1, 0).setFriction(0.9).setCollisionGroups(GROUPS_STATIC),
		);
		this.groundHandle = ground.handle;

		for (const b of [...level.buildings, ...surpriseWalls(level.surprise)]) {
			this.world.createCollider(
				RAPIER.ColliderDesc.cuboid(b.size[0] / 2, b.size[1] / 2, b.size[2] / 2)
					.setTranslation(b.at[0], b.size[1] / 2, b.at[1])
					.setRotation(yawQuat((b.heading ?? 0) * DEG))
					.setFriction(0.6)
					.setCollisionGroups(GROUPS_STATIC),
			);
		}

		this.lanes = level.lanes.map(makeLanePath);
		this.traffic = rollTraffic(level, this.lanes, seed);
		this.traffic.lanes.forEach((rolled, index) => {
			const gap = this.lanes[index].length / Math.max(1, rolled.onRoad.length);
			for (const v of rolled.onRoad) this.addDriver(v, index);
			const reserve = rolled.reserve.map((v) => this.addDriver(v, index));
			for (const e of reserve) this.remove(e);
			this.waiting.push({ line: [], reserve, wait: 0, gap });
		});

		for (const p of level.parked ?? []) this.addVehicle(p.kind, p.at[0], p.at[1], p.heading * DEG, 'parked').vip = p.vip === true;
		for (const b of level.barrels ?? []) this.addBarrel(b[0], b[1]);

		if (this.car.power === 'traps') {
			this.traps = CONFIG.powers.traps.load.map((kind) => (kind === 'oil' ? this.addOil() : this.addBarrel(0, 0)));
			for (const trap of this.traps) this.remove(trap);
		}

		const [w, h, l] = this.car.size;
		this.player = this.addBody('player', [w, h, l], this.car.mass, level.launch.at[0], level.launch.at[1], this.heading * DEG, 'parked');
		this.player.body.setEnabledRotations(false, false, false, true);
		this.surprise = this.addSurprise();
	}

	private addSurprise(): Surprise {
		return new Surprise(this.level.surprise, {
			entities: this.entities,
			player: () => this.player,
			rng: () => this.rng(),
			addProp: (prop, size, mass, at, round = false) => {
				const body = this.world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(at.x, at.y, at.z).setRotation(yawQuat(at.yaw)));
				const shape = round ? RAPIER.ColliderDesc.ball(size[0] / 2) : RAPIER.ColliderDesc.cuboid(size[0] / 2, size[1] / 2, size[2] / 2);
				const collider = this.world.createCollider(shape.setMass(mass).setFriction(0.6).setCollisionGroups(GROUPS_FREE), body);
				const e = this.register('prop', 'laid', body, collider, size, mass, at.yaw);
				e.prop = prop;
				return e;
			},
			hide: (e) => this.remove(e),
			reveal: (e, at) => {
				e.state = 'laid';
				e.body.setEnabled(true);
				e.body.setTranslation({ x: at.x, y: at.y, z: at.z }, true);
				e.body.setRotation(yawQuat(at.yaw), true);
				e.prevPos[0] = Number.NaN;
			},
			blast: (x, y, z, spec, source, origin) => {
				this.bySurprise = true;
				this.link = 1;
				this.blast(x, y, z, spec, source, origin);
				this.link = 0;
				this.bySurprise = false;
			},
			touching: (e, visit) => this.touching(e, visit),
			smash: (e, vx, vy, vz) => this.smash(e, vx, vy, vz),
			fired: () => {
				this.tally.beforeSurprise = this.wrecks;
				this.lastHitTime = this.time;
				this.addTime(CONFIG.clock.add.surprise);
				const money = roundMoney(CONFIG.surprise.value * this.multiplier());
				this.money += money;
				const { name, trigger } = this.level.surprise;
				this.events.push({ type: 'surprise', name, x: trigger[0], z: trigger[1], money });
			},
			landed: (x, z) => this.events.push({ type: 'surpriseLands', x, z }),
		});
	}

	/** What the run counted, for the odd jobs. */
	facts(): Record<FactId, number> {
		return { ...this.tally, ...this.bonus, surpriseHits: this.struck.size, money: this.money, chain: this.bestChain, wrecks: this.wrecks, breakers: this.breakerCount, surprise: this.surprise.state === 'armed' ? 0 : 1, height: Math.floor(this.tally.height) };
	}

	free(): void {
		this.queue.free();
		this.world.free();
	}

	/** The colour of the lights of one group now. */
	lightColor(phase: 0 | 1): LightColor {
		const lights = this.level.lights;
		if (!lights) return 'green';
		const half = lights.green + lights.clear;
		const t = (this.clock * CONFIG.physics.step + this.traffic.lightShift * half * 2) % (half * 2);
		const local = phase === 0 ? t : (t + half) % (half * 2);
		if (local < lights.green) return 'green';
		if (local < lights.green + Math.min(1, lights.clear * 0.5)) return 'amber';
		return 'red';
	}

	step(input: StepInput): void {
		const dt = CONFIG.physics.step;
		this.clock++;
		this.aftertouchActive = false;

		if (this.phase === 'aim') {
			const arc = this.level.launch.arc;
			this.aim = Math.max(-arc, Math.min(arc, input.aim));
			if (input.launch) {
				this.phase = 'approach';
				this.heading = this.level.launch.heading + this.aim;
				this.course = this.heading;
				this.time = 0;
				this.events.push({ type: 'launch' });
			}
		} else if (this.phase !== 'done') {
			this.time += dt;
		}

		if (this.phase === 'approach') this.driveIn(input, dt);
		if (this.phase === 'crash') this.afterCrashInput(input, dt);

		if (this.phase !== 'aim' && this.phase !== 'done') this.usePower(input, dt);
		this.driveTraffic(dt);
		this.slipOnOil(dt);
		this.surprise.move(dt, this.clock * dt);

		for (const e of this.entities) {
			if (e.state === 'gone') continue;
			const v = e.body.linvel();
			e.speedBefore = Math.hypot(v.x, v.y, v.z);
		}

		this.world.step(this.queue);
		this.surprise.touch(this.phase === 'approach' || this.phase === 'crash');
		this.readTouches();
		this.readContacts();
		this.burnFuses(dt);
		this.readBodies();
		this.runClock(dt, input.realMs / 1000);
	}

	private addDriver(v: RolledVehicle, lane: number): Entity {
		lanePlace(this.lanes[lane], v.s, this.place);
		const e = this.addVehicle(v.kind, this.place.x, this.place.z, Math.atan2(this.place.dx, this.place.dz), 'driving');
		e.lane = lane;
		e.s = v.s;
		e.pace = v.pace;
		e.reckless = v.reckless;
		e.fiery = v.fiery;
		e.speed = this.lanes[lane].def.speed * v.pace;
		return e;
	}

	private addVehicle(kind: VehicleKind, x: number, z: number, yaw: number, state: EntityState): Entity {
		const spec = CONFIG.vehicles[kind];
		return this.addBody(kind, spec.size, spec.mass, x, z, yaw, state);
	}

	private addBody(kind: EntityKind, size: [number, number, number], mass: number, x: number, z: number, yaw: number, state: EntityState): Entity {
		const y = size[1] / 2 + 0.25;
		const body = this.world.createRigidBody(
			RAPIER.RigidBodyDesc.dynamic().setTranslation(x, y, z).setRotation(yawQuat(yaw)).setLinearDamping(0.05).setAngularDamping(0.3),
		);
		const collider = this.world.createCollider(
			RAPIER.ColliderDesc.cuboid(size[0] / 2, size[1] / 2, size[2] / 2)
				.setMass(mass)
				.setFriction(CONFIG.physics.friction)
				.setRestitution(CONFIG.physics.restitution)
				.setCollisionGroups(state === 'driving' ? GROUPS_DRIVE : GROUPS_FREE)
				.setActiveEvents(RAPIER.ActiveEvents.CONTACT_FORCE_EVENTS)
				.setContactForceEventThreshold(FORCE_EVENT_FLOOR),
			body,
		);
		if (state === 'driving') body.setEnabledRotations(false, false, false, true);
		return this.register(kind, state, body, collider, size, mass, yaw);
	}

	private addBarrel(x: number, z: number): Entity {
		const body = this.world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(x, 0.62, z).setAngularDamping(0.8).setLinearDamping(0.3));
		const collider = this.world.createCollider(
			RAPIER.ColliderDesc.cylinder(0.6, 0.42)
				.setMass(CONFIG.barrel.mass)
				.setFriction(0.7)
				.setCollisionGroups(GROUPS_FREE)
				.setActiveEvents(RAPIER.ActiveEvents.CONTACT_FORCE_EVENTS)
				.setContactForceEventThreshold(FORCE_EVENT_FLOOR),
			body,
		);
		return this.register('barrel', 'parked', body, collider, [0.84, 1.2, 0.84], CONFIG.barrel.mass, 0);
	}

	private addOil(): Entity {
		const r = CONFIG.powers.traps.oilRadius;
		const body = this.world.createRigidBody(RAPIER.RigidBodyDesc.dynamic());
		const collider = this.world.createCollider(RAPIER.ColliderDesc.cuboid(r, 0.05, r).setCollisionGroups(0), body);
		return this.register('oil', 'laid', body, collider, [r * 2, 0.1, r * 2], 1, 0);
	}

	private register(kind: EntityKind, state: EntityState, body: RAPIER.RigidBody, collider: RAPIER.Collider, size: [number, number, number], mass: number, yaw: number): Entity {
		const t = body.translation();
		const r = body.rotation();
		const e: Entity = {
			id: this.entities.length,
			kind,
			state,
			body,
			collider,
			size,
			mass,
			lane: -1,
			s: 0,
			speed: 0,
			pace: 1,
			reckless: false,
			fiery: (kind === 'car' || kind === 'van') && this.rng() < CONFIG.carFire.share,
			yaw,
			pos: new Float32Array([t.x, t.y, t.z]),
			quat: new Float32Array([r.x, r.y, r.z, r.w]),
			prevPos: new Float32Array([t.x, t.y, t.z]),
			prevQuat: new Float32Array([r.x, r.y, r.z, r.w]),
			speedBefore: 0,
			lastPaid: -10,
			lastFx: -10,
			fuse: -1,
			link: 0,
			exploded: false,
			paint: this.rng(),
			vip: false,
		};
		this.entities.push(e);
		this.byCollider.set(collider.handle, e);
		return e;
	}

	private driveIn(input: StepInput, dt: number): void {
		const body = this.player.body;
		const tuning = CONFIG.player;
		this.turn += (Math.max(-1, Math.min(1, input.steer)) - this.turn) * Math.min(1, tuning.steerResponse * dt);
		const help = Math.abs(this.turn) > 0.05 ? this.assist() : 0;
		const agrees = help * this.turn > 0;
		this.heading += this.turn * (tuning.steerRate * this.car.steer + (agrees ? Math.abs(help) * tuning.assistRate : 0)) * dt;
		this.course += (this.heading - this.course) * Math.min(1, this.car.grip * dt);
		const top = this.level.launch.speed * this.car.speed * (this.ramLeft > 0 ? CONFIG.powers.ram.driveBoost : 1);
		this.approachSpeed = Math.min(top, this.approachSpeed + CONFIG.player.launchAccel * dt);
		const way = this.course * DEG;
		const v = body.linvel();
		body.setLinvel({ x: Math.sin(way) * this.approachSpeed, y: v.y, z: Math.cos(way) * this.approachSpeed }, true);
		body.setRotation(yawQuat(this.heading * DEG), true);
		const longest = this.player.kind === 'player' ? CONFIG.player.approachMaxTime : CONFIG.powers.hop.maxTime;
		if (this.time - this.driveStart > longest) this.startCrash(false);
	}

	/** From -1 to 1: the turn to the vehicle that is the easiest to hit, or 0 when there is none. */
	private assist(): number {
		const { assistRange, assistAngle } = CONFIG.player;
		const [px, , pz] = this.player.pos;
		const way = this.course * DEG;
		let best = assistAngle;
		let turn = 0;
		for (const e of this.entities) {
			if (e.state !== 'driving' && (e.state !== 'parked' || e === this.player || e.kind === 'barrel')) continue;
			const far = Math.hypot(e.pos[0] - px, e.pos[2] - pz);
			if (far > assistRange) continue;
			// Look at where the vehicle will be when the car gets there.
			const t = far / Math.max(10, this.approachSpeed);
			const moving = e.state === 'driving' ? e.speed * t : 0;
			const dx = e.pos[0] + Math.sin(e.yaw) * moving - px;
			const dz = e.pos[2] + Math.cos(e.yaw) * moving - pz;
			const ahead = dx * Math.sin(way) + dz * Math.cos(way);
			if (ahead < 4) continue;
			const off = Math.atan2(dx * Math.cos(way) - dz * Math.sin(way), ahead) / DEG;
			if (Math.abs(off) >= best) continue;
			best = Math.abs(off);
			turn = Math.max(-1, Math.min(1, off / 4));
		}
		return turn;
	}

	private startCrash(hit: boolean): void {
		if (this.phase !== 'approach') return;
		this.phase = 'crash';
		this.lastHitTime = this.time;
		if (hit && !this.hadFirstHit) this.clockHold = CONFIG.clock.holdAtFirstHit;
		if (hit) this.hadFirstHit = true;
		const body = this.player.body;
		body.setEnabledRotations(true, true, true, true);
		body.setLinearDamping(CONFIG.physics.wreckLinearDamping);
		body.setAngularDamping(CONFIG.physics.wreckAngularDamping);
		if (hit) this.events.push({ type: 'firstHit', x: this.player.pos[0], y: this.player.pos[1], z: this.player.pos[2] });
		// A car from a hop is a vehicle of the road, so its crash pays.
		if (this.player.kind !== 'player') this.wreck(this.player);
	}

	private afterCrashInput(input: StepInput, dt: number): void {
		const body = this.player.body;
		const strength = Math.hypot(input.nx, input.nz);
		const pushing = strength > 0.05;
		if (pushing) {
			const tuning = CONFIG.aftertouch;
			const live = this.meter > 0;
			const scale = Math.min(1, strength) / strength;
			this.aimX = input.nx / strength;
			this.aimZ = input.nz / strength;
			const v = body.linvel();
			const along = (v.x * input.nx + v.z * input.nz) / strength;
			const fade = Math.max(0, Math.min(1, (tuning.maxSpeed - along) / 6));
			const push = tuning.accel * this.car.push * this.player.mass * dt * (live ? 1 : tuning.emptyPush);
			const lift = live ? tuning.lift * this.player.mass * dt : 0;
			body.applyImpulse({ x: input.nx * scale * push * fade, y: lift, z: input.nz * scale * push * fade }, true);
			body.applyTorqueImpulse({ x: 0, y: input.nx * scale * CONFIG.aftertouch.spin * dt * this.player.mass, z: 0 }, true);
			this.meter = Math.max(0, this.meter - dt / tuning.timeScale);
			this.aftertouchActive = live;
		}
		if (input.breaker && this.breakerCharge >= 1) {
			this.breakerCount++;
			this.breakerCharge = 0;
			this.addTime(CONFIG.clock.add.breaker);
			const p = body.translation();
			const v = body.linvel();
			const fling = pushing ? CONFIG.breaker.selfPush / Math.max(1, strength) : 0;
			body.setLinvel({ x: v.x * 0.4 + input.nx * fling, y: Math.max(v.y, 0) + CONFIG.breaker.selfJump, z: v.z * 0.4 + input.nz * fling }, true);
			body.applyTorqueImpulse({ x: (this.rng() - 0.5) * 40, y: (this.rng() - 0.5) * 40, z: (this.rng() - 0.5) * 40 }, true);
			this.inBreakerBlast = true;
			this.blast(p.x, p.y, p.z, CONFIG.breaker, 'breaker', this.player);
			this.inBreakerBlast = false;
		}
	}

	/** The direction that a power goes: the nose on the drive in, the push after the crash, or else where the car slides. */
	private powerWay(): [number, number] {
		if (this.phase === 'approach') return [Math.sin(this.course * DEG), Math.cos(this.course * DEG)];
		if (this.aimX !== 0 || this.aimZ !== 0) return [this.aimX, this.aimZ];
		const v = this.player.body.linvel();
		const speed = Math.hypot(v.x, v.z);
		return speed > 1 ? [v.x / speed, v.z / speed] : [Math.sin(this.heading * DEG), Math.cos(this.heading * DEG)];
	}

	get trapsLeft(): number {
		return this.traps.length;
	}

	/** True when the power button does something now. */
	powerReady(): boolean {
		switch (this.car.power) {
			case 'none':
				return false;
			case 'traps':
				return this.traps.length > 0;
			case 'hop':
				return this.phase === 'crash' && this.powerCharge >= 1 && this.hopTarget() !== undefined;
			case 'ram':
				return this.powerCharge >= 1 && this.ramLeft <= 0;
		}
	}

	/** The moving vehicle that a hop goes to: a close one, and best in the direction of the push. */
	hopTarget(): Entity | undefined {
		const [px, , pz] = this.player.pos;
		let best = Infinity;
		let target: Entity | undefined;
		for (const e of this.entities) {
			if (e.state !== 'driving') continue;
			const dx = e.pos[0] - px;
			const dz = e.pos[2] - pz;
			const d = Math.hypot(dx, dz);
			if (d > CONFIG.powers.hop.range || d < 0.1) continue;
			const score = d * (1 - (0.65 * (dx * this.aimX + dz * this.aimZ)) / d);
			if (score >= best) continue;
			best = score;
			target = e;
		}
		return target;
	}

	private usePower(input: StepInput, dt: number): void {
		this.trapWait -= dt;
		if (input.power && this.powerReady()) {
			if (this.car.power === 'traps') this.throwTrap();
			else if (this.car.power === 'hop') this.hop();
			else this.startRam();
		}
		if (this.ramLeft <= 0) return;
		this.ramLeft -= dt;
		if (this.phase !== 'crash') return;
		const [x, z] = this.powerWay();
		const speed = CONFIG.powers.ram.crashSpeed;
		const v = this.player.body.linvel();
		this.player.body.setLinvel({ x: x * speed, y: Math.min(v.y, 2), z: z * speed }, true);
	}

	private throwTrap(): void {
		if (this.trapWait > 0) return;
		const tuning = CONFIG.powers.traps;
		const trap = this.traps.shift();
		if (!trap) return;
		this.trapWait = tuning.cooldown;
		this.powerCount++;
		const [x, z] = this.powerWay();
		const [px, py, pz] = this.player.pos;
		trap.prevPos[0] = Number.NaN;
		if (trap.kind === 'oil') {
			const ahead = this.laneAhead(px, pz, x, z);
			trap.state = 'laid';
			trap.body.setTranslation({ x: px + x * ahead, y: 0.08, z: pz + z * ahead }, true);
			this.oils.push({ e: trap, left: tuning.oilTime });
		} else {
			const speed = (this.phase === 'approach' ? this.approachSpeed : 0) + tuning.throwSpeed;
			trap.state = 'parked';
			trap.fuse = tuning.fuse;
			trap.body.setEnabled(true);
			trap.body.setTranslation({ x: px + x * 5, y: py + 1, z: pz + z * 5 }, true);
			trap.body.setLinvel({ x: x * speed, y: tuning.throwUp, z: z * speed }, true);
		}
		this.events.push({ type: 'trap', kind: trap.kind === 'oil' ? 'oil' : 'barrel' });
	}

	/** Distance to the first traffic lane in a direction. */
	private laneAhead(px: number, pz: number, x: number, z: number): number {
		const tuning = CONFIG.powers.traps;
		for (let d = 8; d <= tuning.oilReach; d++) {
			const ax = px + x * d;
			const az = pz + z * d;
			for (const lane of this.lanes) {
				for (let i = 1; i < lane.xs.length; i++) {
					const sx = lane.xs[i] - lane.xs[i - 1];
					const sz = lane.zs[i] - lane.zs[i - 1];
					const t = Math.max(0, Math.min(1, ((ax - lane.xs[i - 1]) * sx + (az - lane.zs[i - 1]) * sz) / (sx * sx + sz * sz || 1)));
					// Two metres past the edge of the lane, so the slick also reaches the next one.
					if (Math.hypot(ax - lane.xs[i - 1] - sx * t, az - lane.zs[i - 1] - sz * t) < 1) return d + 2;
				}
			}
		}
		return tuning.oilAheadCrash;
	}

	/** Each vehicle that drives into oil spins out. */
	private slipOnOil(dt: number): void {
		const tuning = CONFIG.powers.traps;
		for (const oil of this.oils) {
			oil.left -= dt;
			if (oil.left <= 0) {
				this.remove(oil.e);
				continue;
			}
			const p = oil.e.body.translation();
			for (const e of this.entities) {
				if (e.state !== 'driving' || Math.hypot(e.pos[0] - p.x, e.pos[2] - p.z) > tuning.oilRadius) continue;
				const side = this.rng() < 0.5 ? -1 : 1;
				const fx = Math.sin(e.yaw);
				const fz = Math.cos(e.yaw);
				this.wreck(e);
				this.tally.slipped++;
				e.body.setLinvel({ x: fx * e.speed + fz * side * tuning.oilSlide, y: 0, z: fz * e.speed - fx * side * tuning.oilSlide }, true);
				e.body.setAngvel({ x: 0, y: side * tuning.oilSpin, z: 0 }, true);
			}
		}
		this.oils = this.oils.filter((oil) => oil.left > 0);
	}

	/** The player leaves the wreck, which blows up, and drives another vehicle. */
	private hop(): void {
		const target = this.hopTarget();
		if (!target) return;
		const old = this.player;
		this.powerCharge = 0;
		this.powerCount++;
		this.player = target;
		target.state = 'parked';
		target.lane = -1;
		target.fiery = false;
		target.collider.setCollisionGroups(GROUPS_FREE);
		this.approachSpeed = target.speed;
		target.speed = 0;
		this.heading = target.yaw / DEG;
		this.course = this.heading;
		this.turn = 0;
		this.aimX = 0;
		this.aimZ = 0;
		this.driveStart = this.time;
		this.phase = 'approach';
		const label = isVehicle(target.kind) ? CONFIG.vehicles[target.kind].label : '';
		if (target.kind === 'bus') this.tally.hopBus++;
		this.events.push({ type: 'hop', label });

		old.state = 'wrecked';
		// A tanker has its own, larger blast on the way.
		if (old.kind === 'tanker' && !old.exploded) return;
		old.exploded = true;
		const p = old.body.translation();
		this.blast(p.x, p.y, p.z, CONFIG.powers.hop.blast, 'car', old);
	}

	private startRam(): void {
		this.powerCharge = 0;
		this.powerCount++;
		this.ramLeft = CONFIG.powers.ram.time;
		this.events.push({ type: 'ram' });
	}

	/** What a ram hits flies out of the way, and the car goes on. */
	private ramInto(e: Entity): void {
		if (this.time - e.lastFx < 0.25) return;
		// Nothing moves a train. The trigger of the surprise is light, so it flies like a car.
		if (e.kind === 'prop' && e.prop !== 'trigger') return;
		if (e.state === 'driving' || e.state === 'parked') this.tally.rammed++;
		const tuning = CONFIG.powers.ram;
		const [x, z] = this.powerWay();
		const dx = e.pos[0] - this.player.pos[0];
		const dz = e.pos[2] - this.player.pos[2];
		const side = dx * z - dz * x > 0 ? 1 : -1;
		const speed = (this.phase === 'approach' ? this.approachSpeed : tuning.crashSpeed) * 1.15;
		this.wreck(e);
		e.lastFx = this.time;
		this.lastHitTime = this.time;
		const share = Math.min(1, 3 / e.mass + 0.35);
		e.body.setLinvel({ x: (x * speed + z * side * tuning.throwSide) * share, y: tuning.throwUp * share, z: (z * speed - x * side * tuning.throwSide) * share }, true);
		e.body.setAngvel({ x: (this.rng() - 0.5) * 6, y: side * 4, z: (this.rng() - 0.5) * 6 }, true);
		this.events.push({ type: 'impact', x: e.pos[0], y: e.pos[1], z: e.pos[2], force: 900, big: true, money: 0 });
	}

	/** Calls `visit` for each entity that touches `e` now. */
	private touching(e: Entity, visit: (other: Entity) => void): void {
		const found: Entity[] = [];
		this.world.contactPairsWith(e.collider, (collider) => {
			const other = this.byCollider.get(collider.handle);
			if (!other || other.state === 'gone') return;
			let close = false;
			this.world.contactPair(e.collider, collider, (manifold) => {
				for (let i = 0; i < manifold.numContacts(); i++) if (manifold.contactDist(i) < 0.02) close = true;
			});
			if (close) found.push(other);
		});
		for (const other of found) visit(other);
	}

	/** A heavy part of the surprise drives into something and throws it out of the way. */
	private smash(e: Entity, vx: number, vy: number, vz: number): void {
		if (e.kind === 'prop' || e.kind === 'oil') return;
		if (e.kind === 'barrel') {
			if (!e.exploded && e.fuse < 0) e.fuse = 0;
			return;
		}
		if (this.phase === 'aim' || this.phase === 'done' || this.time - e.lastFx < 0.35) return;
		if (e === this.player && this.phase === 'approach') this.startCrash(true);
		if (isVehicle(e.kind)) this.struck.add(e.id);
		this.wreck(e);
		e.lastFx = this.time;
		this.lastHitTime = this.time;
		const share = Math.min(1, 2 / e.mass + 0.4);
		e.body.setLinvel({ x: vx * share, y: vy * share, z: vz * share }, true);
		e.body.setAngvel({ x: (this.rng() - 0.5) * 8, y: (this.rng() - 0.5) * 8, z: (this.rng() - 0.5) * 8 }, true);
		this.events.push({ type: 'impact', x: e.pos[0], y: e.pos[1], z: e.pos[2], force: 900, big: true, money: 0 });
	}

	private driveTraffic(dt: number): void {
		const tuning = CONFIG.traffic;
		const crashed = this.wrecks > 0;
		const wrecks = crashed ? this.entities.filter((e) => e.state === 'wrecked' || (e.state === 'laid' && e.prop !== undefined && STOPS_TRAFFIC.has(e.prop)) || (e.state === 'parked' && e.kind !== 'barrel' && (e !== this.player || this.phase !== 'approach'))) : [];
		this.sendTraffic(dt, crashed);
		for (const e of this.entities) {
			if (e.state !== 'driving') continue;
			const lane = this.lanes[e.lane];
			const def = lane.def;
			const cruise = def.speed * e.pace * (crashed ? tuning.crashSpeed : 1);
			let allowed = cruise;

			if (def.phase !== undefined && def.stopAt !== undefined && this.lightColor(def.phase) !== 'green') {
				const d = def.stopAt - (e.s + e.size[2] / 2);
				const canStop = (e.speed * e.speed) / (2 * tuning.brake) <= d + 1;
				if (d > -0.5 && canStop) allowed = Math.min(allowed, Math.sqrt(2 * tuning.brake * Math.max(0, d - 0.3)));
			}

			for (const other of this.entities) {
				if (other === e || other.lane !== e.lane || other.state !== 'driving') continue;
				let ahead = other.s - e.s;
				if (def.loop && ahead < 0) ahead += lane.length;
				if (ahead <= 0) continue;
				const gap = ahead - (other.size[2] + e.size[2]) / 2;
				allowed = Math.min(allowed, Math.sqrt(2 * tuning.brake * Math.max(0, gap - tuning.minGap)) + other.speed * 0.5);
			}

			if (!e.reckless) {
				lanePlace(lane, e.s, this.place);
				for (const w of wrecks) {
					if (w.pos[1] > 4) continue;
					const dx = w.pos[0] - this.place.x;
					const dz = w.pos[2] - this.place.z;
					const ahead = dx * this.place.dx + dz * this.place.dz;
					if (ahead <= 0 || ahead > 40) continue;
					if (Math.abs(dx * this.place.dz - dz * this.place.dx) > e.size[0] / 2 + 1.6) continue;
					const gap = ahead - e.size[2] / 2 - Math.min(w.size[2], 5) / 2;
					allowed = Math.min(allowed, Math.sqrt(2 * tuning.brake * 0.8 * Math.max(0, gap - tuning.wreckGap)));
				}
			}

			// A driver cannot stop at once, so a wreck that lands close ahead is still hit.
			if (wrecks.length > 0) allowed = Math.max(allowed, e.speed - tuning.brake * 1.5 * dt);
			e.speed = e.speed > allowed ? allowed : Math.min(allowed, e.speed + tuning.accel * dt);
			e.s += e.speed * dt;

			if (e.s >= lane.length) {
				if (!def.loop) {
					// Out of the picture: wait outside and drive in again later.
					this.remove(e);
					this.waiting[e.lane].line.push(e);
					continue;
				}
				e.s -= lane.length;
			}

			lanePlace(lane, e.s, this.place);
			const target = Math.atan2(this.place.dx, this.place.dz);
			let turn = target - e.yaw;
			while (turn > Math.PI) turn -= Math.PI * 2;
			while (turn < -Math.PI) turn += Math.PI * 2;
			e.yaw += Math.max(-3 * dt, Math.min(3 * dt, turn));

			const body = e.body;
			const p = body.translation();
			const v = body.linvel();
			body.setLinvel(
				{
					x: this.place.dx * e.speed + (this.place.x - p.x) * tuning.laneHold,
					y: v.y,
					z: this.place.dz * e.speed + (this.place.z - p.z) * tuning.laneHold,
				},
				true,
			);
			body.setRotation(yawQuat(e.yaw), true);
		}
	}

	/** Lets the next waiting vehicle of each lane drive in, when its time has come and the lane is clear. */
	private sendTraffic(dt: number, crashed: boolean): void {
		this.waiting.forEach((lane, index) => {
			lane.wait -= dt;
			if (lane.wait > 0 || lane.line.length === 0) return;
			const e = lane.line[0];
			for (const other of this.entities) {
				if (other.lane !== index || other.state !== 'driving') continue;
				if (other.s - other.size[2] / 2 < e.size[2] / 2 + CONFIG.traffic.minGap + 2) return;
			}
			lane.line.shift();
			const path = this.lanes[index];
			lanePlace(path, 0, this.place);
			e.state = 'driving';
			e.s = 0;
			e.speed = path.def.speed * e.pace;
			e.yaw = Math.atan2(this.place.dx, this.place.dz);
			e.body.setEnabled(true);
			e.body.setTranslation({ x: this.place.x, y: e.size[1] / 2 + 0.05, z: this.place.z }, true);
			e.body.setRotation(yawQuat(e.yaw), true);
			e.collider.setCollisionGroups(crashed ? GROUPS_DRIVE_WILD : GROUPS_DRIVE);
			// Not a number marks a jump, so the view does not blend from the old place.
			e.prevPos[0] = Number.NaN;
			const [low, high] = CONFIG.traffic.gapSpread;
			lane.wait = (lane.gap / path.def.speed) * (low + (high - low) * this.traffic.lanes[index].rng());
		});
	}

	/**
	 * Any touch between a driven vehicle and another vehicle is a crash.
	 * A driven body gets a new speed on each step, and the engine then often reports no force
	 * for its contacts. So this looks at the contacts and not at the force.
	 */
	private readTouches(): void {
		if (this.phase !== 'approach' && this.phase !== 'crash') return;
		for (const e of this.entities) {
			const launched = e === this.player && this.phase === 'approach';
			const ramming = e === this.player && this.ramLeft > 0;
			if (e.state !== 'driving' && !launched && !ramming) continue;
			let other: Entity | undefined;
			const rammed: Entity[] = [];
			this.world.contactPairsWith(e.collider, (collider) => {
				const found = this.byCollider.get(collider.handle);
				if (other || !found || found.kind === 'barrel' || found.state === 'gone') return;
				this.world.contactPair(e.collider, collider, (manifold) => {
					for (let i = 0; i < manifold.numContacts(); i++) if (manifold.contactDist(i) < 0.02) other = found;
				});
				if (ramming && other) {
					rammed.push(other);
					other = undefined;
				}
			});
			for (const hit of rammed) this.ramInto(hit);
			if (other && other === this.player && this.ramLeft > 0) this.ramInto(e);
			else if (other && !this.softTouch(e, other)) this.collide(e, other);
		}
	}

	/** True when traffic only rolls up to something. It then stops in the queue and is not wrecked. */
	private softTouch(a: Entity, b: Entity): boolean {
		if (a === this.player || b === this.player) return false;
		const speed = (e: Entity): { x: number; z: number } => (e.state === 'driving' ? { x: Math.sin(e.yaw) * e.speed, z: Math.cos(e.yaw) * e.speed } : e.body.linvel());
		const va = speed(a);
		const vb = speed(b);
		return Math.hypot(va.x - vb.x, va.z - vb.z) < CONFIG.traffic.bumpSpeed;
	}

	/** Lets go of both vehicles at the speed that they had, so the engine makes a real collision of it. */
	private collide(a: Entity, b: Entity): void {
		const withPlayer = a === this.player || b === this.player;
		for (const e of [a, b]) {
			const launched = e === this.player && this.phase === 'approach';
			if (e.state !== 'driving' && !launched) continue;
			const way = launched ? this.course * DEG : e.yaw;
			const speed = launched ? this.approachSpeed : e.speed;
			e.body.setLinvel({ x: Math.sin(way) * speed, y: e.body.linvel().y, z: Math.cos(way) * speed }, true);
		}
		if (withPlayer) this.startCrash(true);
		const x = (a.pos[0] + b.pos[0]) / 2;
		const y = (a.pos[1] + b.pos[1]) / 2;
		const z = (a.pos[2] + b.pos[2]) / 2;
		const force = 60 * Math.max(a.speedBefore, b.speedBefore) * Math.min(a.mass, b.mass);
		this.link = withPlayer ? 0 : Math.max(a.link, b.link);
		for (const e of [a, b]) {
			if (e.state === 'driving' || (e.state === 'parked' && withPlayer)) this.wreck(e);
			e.lastFx = this.time;
		}
		this.link = 0;
		this.events.push({ type: 'impact', x, y, z, force, big: withPlayer, money: 0 });
	}

	private readContacts(): void {
		this.contacts.length = 0;
		this.queue.drainContactForceEvents((event) => {
			const h1 = event.collider1();
			const h2 = event.collider2();
			this.contacts.push({
				a: this.byCollider.get(h1),
				b: this.byCollider.get(h2),
				ground: h1 === this.groundHandle || h2 === this.groundHandle,
				force: event.totalForceMagnitude(),
			});
		});
		if (this.phase === 'aim' || this.phase === 'done') return;

		for (const c of this.contacts) {
			if (c.ground) continue;
			const a = c.a ?? c.b;
			const b = c.a ? c.b : undefined;
			if (!a || a.state === 'gone' || b?.state === 'gone') continue;

			if (this.phase === 'approach' && (a === this.player || b === this.player) && !(this.ramLeft > 0 && b) && (c.force > CONFIG.damage.playerHitForce || (b !== undefined && a.kind !== 'barrel' && b.kind !== 'barrel'))) {
				this.startCrash(true);
			}

			const speed = Math.max(a.speedBefore, b ? b.speedBefore : 0);
			const wasWreckedA = a.state === 'wrecked';
			const wasWreckedB = b?.state === 'wrecked';
			this.link = a === this.player || b === this.player ? 0 : Math.max(a.link, b?.link ?? 0);
			const paid = this.hit(a, b, c.force, speed) + (b ? this.hit(b, a, c.force, speed) : 0);
			this.link = 0;

			const first = !wasWreckedA || (b !== undefined && !wasWreckedB);
			const hard = c.force > CONFIG.damage.wreckForce && speed > 3;
			if ((first || hard) && this.time - a.lastFx > 0.1) {
				a.lastFx = this.time;
				if (b) b.lastFx = this.time;
				const x = b ? (a.pos[0] + b.pos[0]) / 2 : a.pos[0];
				const y = b ? (a.pos[1] + b.pos[1]) / 2 : a.pos[1];
				const z = b ? (a.pos[2] + b.pos[2]) / 2 : a.pos[2];
				this.events.push({ type: 'impact', x, y, z, force: c.force, big: c.force > CONFIG.damage.bigForce, money: paid });
			}
		}
	}

	/** Works out what one contact does to the entity `e`. Returns extra money that it paid. */
	private hit(e: Entity, other: Entity | undefined, force: number, speed: number): number {
		const damage = CONFIG.damage;
		if (e.kind === 'barrel') {
			if (!e.exploded && e.fuse < 0 && force > damage.barrelForce && speed > 2) {
				e.fuse = 0;
				e.link = this.link;
			}
			return 0;
		}
		if (!isVehicle(e.kind)) return 0;

		if (e.state === 'driving') {
			if (other && !this.softTouch(e, other)) this.wreck(e);
			return 0;
		}
		if (e.state === 'parked') {
			if ((force > damage.wreckForce || other === this.player) && speed > 1.5) this.wreck(e);
			return 0;
		}
		if (force > damage.igniteForce && (e.kind === 'car' || e.kind === 'van')) this.ignite(e);
		if (force > damage.wreckForce * 2 && speed > 4 && this.time - e.lastPaid > damage.impactCooldown) {
			e.lastPaid = this.time;
			this.lastHitTime = this.time;
			const money = roundMoney(Math.min(damage.impactMoneyMax, force * damage.impactMoneyPerForce) * this.multiplier());
			this.money += money;
			return money;
		}
		return 0;
	}

	multiplier(): number {
		return Math.max(1, Math.min(CONFIG.score.maxMultiplier, this.chain));
	}

	private addToChain(): void {
		this.chain = this.chainTimer > 0 ? this.chain + 1 : 1;
		this.chainTimer = CONFIG.score.chainWindow;
		this.bestChain = Math.max(this.bestChain, this.chain);
		if (this.chain % CONFIG.clock.chainStep === 0) this.addTime(CONFIG.clock.add.chain);
		this.lastHitTime = this.time;
	}

	/** The first wreck: traffic can now hit traffic, and the vehicles outside start to drive in. */
	private alarm(): void {
		for (const e of this.entities) if (e.state === 'driving') e.collider.setCollisionGroups(GROUPS_DRIVE_WILD);
		for (const lane of this.waiting) {
			lane.line.push(...lane.reserve);
			lane.reserve = [];
			lane.gap = Math.min(lane.gap, CONFIG.traffic.reserveGap);
			lane.wait = 0;
		}
	}

	private ignite(e: Entity): void {
		if (e.fuse < 0 && !e.exploded) e.fuse = CONFIG.carFire.fuse * (0.7 + 0.6 * this.rng());
	}

	/** A new wreck puts some push back in the meter and fills the Crashbreaker. */
	private reward(): void {
		this.meter = Math.min(CONFIG.aftertouch.meter, this.meter + CONFIG.aftertouch.refill);
		// The wrecks of a Crashbreaker do not pay for the next one. If they did, it would never run out.
		if (this.inBreakerBlast) return;
		if ((this.car.breakerRecharges || this.breakerCount === 0) && this.breakerCharge < 1) {
			this.breakerCharge = this.breakerCount === 0 ? Math.min(1, this.breakerCharge + 1 / this.car.breakerStart + 1e-9) : fill(this.breakerCharge, this.breakerCount, CONFIG.breaker);
			if (this.breakerCharge >= 1) this.events.push({ type: 'breakerReady' });
		}
		const power = this.car.power;
		if ((power === 'hop' || power === 'ram') && this.powerCharge < 1 && this.ramLeft <= 0) {
			this.powerCharge = fill(this.powerCharge, this.powerCount, CONFIG.powers[power]);
			if (this.powerCharge >= 1) this.events.push({ type: 'powerReady' });
		}
	}

	private wreck(e: Entity): void {
		if (e.state !== 'driving' && e.state !== 'parked') return;
		if (!isVehicle(e.kind)) return;
		e.state = 'wrecked';
		if (e.vip) this.tally.vip = 1;
		e.link = this.link;
		e.lastPaid = this.time;
		e.collider.setCollisionGroups(GROUPS_FREE);
		e.body.setEnabledRotations(true, true, true, true);
		e.body.setLinearDamping(CONFIG.physics.wreckLinearDamping);
		e.body.setAngularDamping(CONFIG.physics.wreckAngularDamping);

		const spec = CONFIG.vehicles[e.kind];
		this.addToChain();
		const mult = this.multiplier();
		const money = roundMoney(spec.value * mult);
		this.money += money;
		if (this.wrecks === 0) this.alarm();
		this.wrecks++;
		if (spec.bonus) this.addTime(CONFIG.clock.add.bonusWreck);
		if (e.kind === 'bus') this.bonus.bus++;
		if (e.kind === 'tanker') this.bonus.tanker++;
		if (spec.explodes && e.fuse < 0) e.fuse = CONFIG.tanker.fuse;
		if (e.fiery) this.ignite(e);
		this.reward();
		this.events.push({ type: 'wreck', id: e.id, x: e.pos[0], y: e.pos[1], z: e.pos[2], money, mult, bonus: spec.bonus, label: spec.label });
	}

	private burnFuses(dt: number): void {
		for (const e of this.entities) {
			if (e.fuse < 0 || e.exploded || e.state === 'gone') continue;
			e.fuse -= dt;
			if (e.fuse > 0) continue;
			e.exploded = true;
			this.link = e.link + 1;
			const p = e.body.translation();
			if (e.kind === 'barrel') {
				this.remove(e);
				this.blast(p.x, p.y, p.z, CONFIG.barrel, 'barrel', e);
			} else if (e.kind !== 'tanker') {
				e.body.applyImpulse({ x: 0, y: e.mass * 8, z: 0 }, true);
				e.body.applyTorqueImpulse({ x: (this.rng() - 0.5) * 18, y: (this.rng() - 0.5) * 8, z: (this.rng() - 0.5) * 18 }, true);
				this.blast(p.x, p.y, p.z, CONFIG.carFire, 'car', e);
			} else {
				e.body.applyImpulse({ x: 0, y: e.mass * 9, z: 0 }, true);
				e.body.applyTorqueImpulse({ x: (this.rng() - 0.5) * 120, y: (this.rng() - 0.5) * 60, z: (this.rng() - 0.5) * 120 }, true);
				this.blast(p.x, p.y, p.z, CONFIG.tanker, 'tanker', e);
			}
			this.link = 0;
		}
	}

	private blast(x: number, y: number, z: number, full: BlastSpec, source: BlastSource, origin: Entity): void {
		// The first blast of a chain is at full size. A blast that another blast set off is weaker.
		const size = Math.max(CONFIG.links.smallest, CONFIG.links.fade ** Math.max(0, this.link - 1));
		const spec = { radius: full.radius * size, impulse: full.impulse * size, lift: full.lift };
		let thrown = 0;
		for (const e of this.entities) {
			if (e === origin || e.state === 'gone' || e.kind === 'oil') continue;
			if (e.kind === 'prop' && e.prop !== 'trigger') continue;
			// A blast does not stop a car that the player drives.
			if (e === this.player && this.phase === 'approach') continue;
			const p = e.body.translation();
			let dx = p.x - x;
			let dz = p.z - z;
			const flat = Math.hypot(dx, dz);
			const d = Math.hypot(flat, p.y - y);
			if (d > spec.radius + e.size[2] / 2) continue;
			// Only the blast of the player sets off the surprise. Barrels go off all the time.
			if (e.kind === 'prop' && source === 'breaker') this.surprise.fire();

			if (e.kind === 'barrel') {
				if (!e.exploded && e.fuse < 0) {
					e.fuse = CONFIG.barrel.fuseBase + d * CONFIG.barrel.fusePerMetre;
					e.link = this.link;
				}
			} else if (isVehicle(e.kind)) {
				if (this.bySurprise) this.struck.add(e.id);
				if (e.state !== 'wrecked') this.wreck(e);
				if (CONFIG.vehicles[e.kind].explodes && !e.exploded) e.fuse = e.fuse < 0 ? CONFIG.tanker.fuse * 0.6 : Math.min(e.fuse, CONFIG.tanker.fuse * 0.6);
				thrown++;
			}

			if (flat > 0.01) {
				dx /= flat;
				dz /= flat;
			} else {
				const angle = this.rng() * Math.PI * 2;
				dx = Math.cos(angle);
				dz = Math.sin(angle);
			}
			const falloff = 0.3 + 0.7 * Math.max(0, 1 - d / spec.radius);
			const j = spec.impulse * falloff * Math.sqrt(e.mass);
			e.body.applyImpulse({ x: dx * j, y: spec.lift * j, z: dz * j }, true);
			const spin = j * 1.2;
			e.body.applyTorqueImpulse({ x: (this.rng() - 0.5) * spin, y: (this.rng() - 0.5) * spin, z: (this.rng() - 0.5) * spin }, true);
		}

		let money = 0;
		let label = 'Crashbreaker';
		if (source === 'barrel') {
			this.addToChain();
			this.bonus.barrel++;
			money = roundMoney(CONFIG.score.barrelValue * this.multiplier());
			label = 'Barrel';
		} else if (source === 'breaker') {
			money = roundMoney(CONFIG.score.breakerBonus * thrown * this.multiplier());
		} else {
			if (source === 'tanker') label = 'Tanker blast';
			else if (source === 'surprise') label = this.level.surprise.name;
			else if (source === 'firework') label = 'Rocket';
			else label = 'Car blast';
			if (source === 'car' && thrown > 0) this.chainTimer = CONFIG.score.chainWindow;
			money = roundMoney(CONFIG.score.breakerBonus * thrown * this.multiplier());
		}
		this.money += money;
		this.lastHitTime = this.time;
		this.events.push({ type: 'blast', x, y, z, radius: spec.radius, source, money, label });
	}

	private remove(e: Entity): void {
		e.state = 'gone';
		e.body.setEnabled(false);
	}

	private readBodies(): void {
		for (const e of this.entities) {
			if (e.state === 'gone') continue;
			const jumped = Number.isNaN(e.prevPos[0]);
			if (!jumped) {
				e.prevPos.set(e.pos);
				e.prevQuat.set(e.quat);
			}
			const t = e.body.translation();
			const r = e.body.rotation();
			e.pos[0] = t.x;
			e.pos[1] = t.y;
			e.pos[2] = t.z;
			e.quat[0] = r.x;
			e.quat[1] = r.y;
			e.quat[2] = r.z;
			e.quat[3] = r.w;
			if (jumped) {
				e.prevPos.set(e.pos);
				e.prevQuat.set(e.quat);
			}
			if (t.y > this.tally.height && e.state === 'wrecked') this.tally.height = t.y;
			if (t.y < CONFIG.run.killY && e !== this.player) this.remove(e);
		}
	}

	private addTime(seconds: number): void {
		const added = Math.min(seconds, CONFIG.clock.maxAdded - this.timeAdded);
		if (added <= 0 || this.phase === 'done') return;
		this.timeAdded += added;
		this.timeLeft += added;
		this.events.push({ type: 'time', seconds: added });
	}

	private runClock(dt: number, real: number): void {
		if (this.phase !== 'approach' && this.phase !== 'crash') return;

		if (this.chainTimer > 0) {
			this.chainTimer -= dt;
			if (this.chainTimer <= 0) {
				this.chainTimer = 0;
				if (this.chain > 1) this.events.push({ type: 'chainBreak', chain: this.chain });
				this.chain = 0;
			}
		}

		this.settleLeft = -1;
		if (this.clockHold > 0) this.clockHold -= real;
		else this.timeLeft = Math.max(0, this.timeLeft - real);
		let over = false;
		if (this.timeLeft <= 0) {
			this.overtime += real;
			over = this.overtime >= CONFIG.clock.waitForFire || !this.fuseBurning();
		}
		if (this.phase === 'crash') {
			if (this.quietFrom !== this.lastHitTime) {
				this.quietFrom = this.lastHitTime;
				this.quiet = 0;
			} else {
				this.quiet += real;
			}
			const quiet = this.quiet;
			const run = CONFIG.run;
			const armed = this.breakerCount === 0 || this.breakerCharge >= 1 || this.traps.length > 0 || (this.car.power !== 'none' && this.car.power !== 'traps' && this.powerCharge >= 1);
			const limit = armed ? run.settleTimeArmed : run.settleTime;
			if (quiet > limit - run.settleWarn && !this.trafficIncoming() && !this.fuseBurning()) {
				this.settleLeft = Math.max(0, limit - quiet);
				if (quiet >= limit) over = true;
			}
		}
		if (over) {
			this.phase = 'done';
			this.settleLeft = -1;
			this.events.push({ type: 'end' });
		}
	}

	/** True while something is on its way to blow up, so the run must not end yet. */
	private fuseBurning(): boolean {
		return this.surprise.state === 'running' || this.entities.some((e) => e.fuse >= 0 && !e.exploded && e.state !== 'gone');
	}

	/** True when a driver who does not brake has a wreck on the lane, close ahead. */
	private trafficIncoming(): boolean {
		const wrecks = this.entities.filter((e) => e.state === 'wrecked' || e === this.player);
		for (const e of this.entities) {
			if (e.state !== 'driving' || !e.reckless || e.speed < 2) continue;
			const lane = this.lanes[e.lane];
			for (let ahead = 3; ahead <= 48; ahead += 3) {
				const s = e.s + ahead;
				if (!lane.def.loop && s > lane.length) break;
				lanePlace(lane, s, this.place);
				for (const w of wrecks) {
					if (Math.abs(w.pos[0] - this.place.x) < 3.2 && Math.abs(w.pos[2] - this.place.z) < 3.2 && w.pos[1] < 5) return true;
				}
			}
		}
		return false;
	}
}

function isVehicle(kind: EntityKind): kind is VehicleKind {
	return kind in CONFIG.vehicles;
}

function yawQuat(yaw: number): { x: number; y: number; z: number; w: number } {
	return { x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) };
}

/** One more wreck in a bar that gets larger with each use. */
function fill(charge: number, uses: number, tuning: { wrecksToFill: number; wrecksToFillMore: number }): number {
	const needed = tuning.wrecksToFill + tuning.wrecksToFillMore * Math.max(0, uses - 1);
	return Math.min(1, charge + 1 / needed + 1e-9);
}

function roundMoney(value: number): number {
	return Math.round(value / 10) * 10;
}
