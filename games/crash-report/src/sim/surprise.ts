import RAPIER from '@dimforge/rapier3d-compat';
import { CONFIG } from '../config.ts';
import type { BlastSpec } from '../config.ts';
import type { BuildingDef, Point, SurpriseDef } from '../levels/types.ts';
import type { BlastSource, Entity } from './sim.ts';

/**
 * The big surprise of a junction: one thing that waits until the player sets it off.
 * The player hits the trigger with a wreck, or reaches it with the Crashbreaker. It works once in each run.
 * Each kind has a part that waits (`wait`) and a part that plays (`play`).
 */

export type PropId = 'trigger' | 'loco' | 'wagon' | 'load' | 'canopy' | 'rocket' | 'globe' | 'blimp';
export type SurpriseState = 'armed' | 'running' | 'done';

interface Spot {
	x: number;
	y: number;
	z: number;
	yaw: number;
}

/** What the surprise needs from the sim. */
export interface SurpriseHost {
	readonly entities: Entity[];
	/** The car of the player. A hop changes it. */
	player(): Entity;
	rng(): number;
	addProp(prop: PropId, size: [number, number, number], mass: number, at: Spot, round?: boolean): Entity;
	/** Takes a prop off the junction, and puts it back. */
	hide(e: Entity): void;
	reveal(e: Entity, at: Spot): void;
	blast(x: number, y: number, z: number, spec: BlastSpec, source: BlastSource, origin: Entity): void;
	/** Calls `visit` for each entity that touches `e` now. */
	touching(e: Entity, visit: (other: Entity) => void): void;
	/** Wrecks what a heavy prop drives into, and throws it out of the way. */
	smash(e: Entity, vx: number, vy: number, vz: number): void;
	fired(): void;
	/** The moment that the surprise reaches the traffic. The news shows this one. */
	landed(x: number, z: number): void;
}

const DEG = Math.PI / 180;
const DYNAMIC = RAPIER.RigidBodyType.Dynamic;

/** Solid parts that the surprise adds to a junction, in the form of buildings. The camera stays out of them too. */
export function surpriseWalls(def: SurpriseDef | undefined): BuildingDef[] {
	if (def?.kind === 'train') {
		const { tunnelAt, tunnelSize } = CONFIG.surprise.train;
		return [-1, 1].map((side) => ({ at: along(def, side * tunnelAt), size: tunnelSize, heading: def.heading }));
	}
	if (def?.kind === 'globe') return [{ at: def.at, size: CONFIG.surprise.globe.plinth }];
	return [];
}

/** True when a point is on ground that the surprise needs, so no tree may stand there. */
export function surpriseNeeds(def: SurpriseDef | undefined, x: number, z: number): boolean {
	if (!def) return false;
	if (Math.hypot(x - def.trigger[0], z - def.trigger[1]) < 5) return true;
	const dx = x - def.at[0];
	const dz = z - def.at[1];
	if (def.kind === 'train') {
		const yaw = def.heading * DEG;
		const ahead = dx * Math.sin(yaw) + dz * Math.cos(yaw);
		return Math.abs(dx * Math.cos(yaw) - dz * Math.sin(yaw)) < 7 && Math.abs(ahead) < CONFIG.surprise.train.tunnelAt + 12;
	}
	return Math.hypot(dx, dz) < 12;
}

/** A place on the line of the surprise, `d` metres from its middle. */
function along(def: SurpriseDef, d: number): Point {
	return [def.at[0] + Math.sin(def.heading * DEG) * d, def.at[1] + Math.cos(def.heading * DEG) * d];
}

export class Surprise {
	readonly def: SurpriseDef;
	readonly trigger: Entity;
	state: SurpriseState = 'armed';
	/** Seconds since the trigger. */
	age = 0;
	private host: SurpriseHost;
	private props: Entity[] = [];
	private hasLanded = false;
	private stage = 0;
	private flights: { e: Entity; from: Spot; to: Point; start: number }[] = [];
	private angle = 0;
	private way = 0;
	private reach = 0;
	private from: Spot = { x: 0, y: 0, z: 0, yaw: 0 };

	constructor(def: SurpriseDef, host: SurpriseHost) {
		this.def = def;
		this.host = host;
		const tuning = CONFIG.surprise;
		this.trigger = host.addProp('trigger', tuning.triggerSize, tuning.triggerMass, { x: def.trigger[0], y: tuning.triggerSize[1] / 2, z: def.trigger[1], yaw: 0 });
		this.trigger.body.setBodyType(DYNAMIC, false);
		const [x, z] = def.at;
		const yaw = def.heading * DEG;
		switch (def.kind) {
			case 'train':
				for (let i = 0; i <= tuning.train.wagons; i++) this.props.push(host.addProp(i === 0 ? 'loco' : 'wagon', tuning.train.size, 60, { x, y: tuning.train.size[1] / 2 + 0.3, z, yaw }));
				for (const e of this.props) host.hide(e);
				break;
			case 'crane':
				this.props.push(host.addProp('load', tuning.crane.size, 14, this.trolley(0)));
				break;
			case 'station':
				this.props.push(host.addProp('canopy', tuning.station.canopy, 5, { x, y: tuning.station.canopyY, z, yaw }));
				break;
			case 'fireworks':
				for (let i = 0; i < tuning.fireworks.count; i++) this.props.push(host.addProp('rocket', [0.5, 0.5, 2], 0.1, { x, y: 2, z, yaw: 0 }));
				for (const e of this.props) {
					e.collider.setCollisionGroups(0);
					host.hide(e);
				}
				break;
			case 'globe': {
				const r = tuning.globe.radius;
				this.props.push(host.addProp('globe', [r * 2, r * 2, r * 2], 30, { x, y: tuning.globe.plinth[1] + r, z, yaw: 0 }, true));
				break;
			}
			case 'blimp': {
				const e = host.addProp('blimp', tuning.blimp.size, 8, this.cruise(0));
				e.collider.setCollisionGroups(0);
				this.props.push(e);
				break;
			}
		}
	}

	/** The thing that hangs or flies while the surprise waits. The view draws the cable to it. */
	get main(): Entity {
		return this.props[0];
	}

	/** Sets it off. Nothing happens the second time. */
	fire(): void {
		if (this.state !== 'armed') return;
		this.state = 'running';
		this.age = 0;
		this.host.fired();
	}

	/** Moves the parts. Call it before the physics step. `clock` is the time since the junction began. */
	move(dt: number, clock: number): void {
		if (this.state === 'armed') {
			if (this.def.kind === 'crane') this.place(this.main, this.trolley(clock));
			if (this.def.kind === 'blimp') this.place(this.main, this.cruise(clock));
			return;
		}
		if (this.state === 'done') return;
		this.age += dt;
		if (this.age > CONFIG.surprise.longest) {
			this.state = 'done';
			return;
		}
		switch (this.def.kind) {
			case 'train':
				return this.runTrain();
			case 'crane':
				return this.dropLoad();
			case 'station':
				return this.burnStation();
			case 'fireworks':
				return this.shootRockets();
			case 'globe':
				return this.rollGlobe(dt);
			case 'blimp':
				return this.sinkBlimp();
		}
	}

	/** Looks at what touches the parts. Call it after the physics step. */
	touch(live: boolean): void {
		if (this.state === 'armed' && live) {
			let hit = false;
			const player = this.host.player();
			this.host.touching(this.trigger, (other) => {
				if (other === player || (other.state === 'wrecked' && other.speedBefore > CONFIG.surprise.wreckSpeed)) hit = true;
			});
			if (hit) this.fire();
			return;
		}
		if (this.state !== 'running') return;
		if (this.def.kind === 'train') {
			const { speed, throwUp } = CONFIG.surprise.train;
			const yaw = this.def.heading * DEG;
			const fx = Math.sin(yaw);
			const fz = Math.cos(yaw);
			for (const e of this.props) {
				if (e.state === 'gone') continue;
				this.host.touching(e, (other) => {
					const side = (other.pos[0] - e.pos[0]) * fz - (other.pos[2] - e.pos[2]) * fx > 0 ? 1 : -1;
					this.land(other.pos[0], other.pos[2]);
					this.host.smash(other, fx * speed * 0.8 + fz * side * 9, throwUp, fz * speed * 0.8 - fx * side * 9);
				});
			}
		}
		if (this.def.kind === 'globe' && this.age > CONFIG.surprise.globe.wobble) {
			const e = this.main;
			const v = e.body.linvel();
			this.host.touching(e, (other) => {
				const dx = other.pos[0] - e.pos[0];
				const dz = other.pos[2] - e.pos[2];
				const d = Math.hypot(dx, dz) || 1;
				this.land(other.pos[0], other.pos[2]);
				this.host.smash(other, v.x * 0.8 + (dx / d) * 8, CONFIG.surprise.globe.throwUp, v.z * 0.8 + (dz / d) * 8);
			});
		}
	}

	private land(x: number, z: number): void {
		if (this.hasLanded) return;
		this.hasLanded = true;
		this.host.landed(x, z);
	}

	private place(e: Entity, at: Spot): void {
		e.body.setNextKinematicTranslation({ x: at.x, y: at.y, z: at.z });
		e.body.setNextKinematicRotation({ x: 0, y: Math.sin(at.yaw / 2), z: 0, w: Math.cos(at.yaw / 2) });
	}

	private blast(x: number, y: number, z: number, spec: BlastSpec, source: BlastSource = 'surprise'): void {
		this.land(x, z);
		this.host.blast(x, y, z, spec, source, this.main);
	}

	// --- Train ---

	private runTrain(): void {
		const { speed, horn, tunnelAt, spacing, size } = CONFIG.surprise.train;
		const yaw = this.def.heading * DEG;
		let last = false;
		this.props.forEach((e, i) => {
			const d = (this.age - horn) * speed - i * spacing;
			if (d < 0) return;
			const out = d > tunnelAt * 2;
			if (i === this.props.length - 1) last = out;
			if (out) {
				if (e.state !== 'gone') this.host.hide(e);
				return;
			}
			const [x, z] = along(this.def, d - tunnelAt);
			const at = { x, y: size[1] / 2 + 0.3, z, yaw };
			if (e.state === 'gone') this.host.reveal(e, at);
			else this.place(e, at);
		});
		if (last) this.state = 'done';
	}

	// --- Crane ---

	/** The load goes to and fro under the arm of the crane, so the player can pick the moment. */
	private trolley(clock: number): Spot {
		const { reach, swing, height } = CONFIG.surprise.crane;
		const middle = (reach[0] + reach[1]) / 2;
		const [x, z] = along(this.def, middle + Math.sin(clock * swing) * ((reach[1] - reach[0]) / 2));
		return { x, y: height, z, yaw: this.def.heading * DEG };
	}

	private dropLoad(): void {
		const { delay, fall, size, blast } = CONFIG.surprise.crane;
		const e = this.main;
		if (this.stage === 0 && this.age >= delay) {
			this.stage = 1;
			e.body.setBodyType(DYNAMIC, true);
			e.body.setLinvel({ x: 0, y: -fall, z: 0 }, true);
		}
		if (this.stage === 1 && (e.pos[1] < size[1] / 2 + 1.6 || this.age > delay + 2.5)) {
			this.state = 'done';
			this.blast(e.pos[0], 0.5, e.pos[2], blast);
		}
	}

	// --- Gas station ---

	private burnStation(): void {
		const { steps } = CONFIG.surprise.station;
		const step = steps[this.stage];
		if (this.age < step.at) return;
		const [x, z] = along(this.def, step.along);
		this.stage++;
		this.blast(x, 0.8, z, step.blast);
		if (this.stage < steps.length) return;
		this.state = 'done';
		const e = this.main;
		e.exploded = true;
		e.body.setBodyType(DYNAMIC, true);
		e.body.setLinvel({ x: (this.host.rng() - 0.5) * 6, y: 19, z: -11 }, true);
		e.body.setAngvel({ x: 2.5, y: 0.6, z: (this.host.rng() - 0.5) * 3 }, true);
	}

	// --- Fireworks ---

	private shootRockets(): void {
		const { delay, gap, flight, arc, blast, range } = CONFIG.surprise.fireworks;
		if (this.stage < this.props.length && this.age >= delay + this.stage * gap) {
			const e = this.props[this.stage++];
			const from = { x: this.def.at[0], y: 2, z: this.def.at[1], yaw: 0 };
			const to = this.rocketTarget(range);
			from.yaw = Math.atan2(to[0] - from.x, to[1] - from.z);
			this.flights.push({ e, from, to, start: this.age });
			this.host.reveal(e, from);
		}
		for (const f of this.flights) {
			const t = (this.age - f.start) / flight;
			if (t < 1) {
				const pitch = -Math.atan2(arc * 4 * (1 - 2 * t), Math.hypot(f.to[0] - f.from.x, f.to[1] - f.from.z));
				f.e.body.setNextKinematicTranslation({ x: f.from.x + (f.to[0] - f.from.x) * t, y: 2 + arc * 4 * t * (1 - t), z: f.from.z + (f.to[1] - f.from.z) * t });
				f.e.body.setNextKinematicRotation(turn(f.from.yaw, pitch));
				continue;
			}
			this.host.hide(f.e);
			this.blast(f.to[0], 1.2, f.to[1], blast, 'firework');
		}
		this.flights = this.flights.filter((f) => f.e.state !== 'gone');
		if (this.stage === this.props.length && this.flights.length === 0) this.state = 'done';
	}

	/** A vehicle that no rocket goes to yet, or any place on the junction. */
	private rocketTarget(range: number): Point {
		const free = this.host.entities.filter(
			(e) => (e.state === 'driving' || e.state === 'parked') && e.kind !== 'barrel' && e.kind !== 'player' && Math.hypot(e.pos[0] - this.def.at[0], e.pos[2] - this.def.at[1]) < range && !this.flights.some((f) => Math.hypot(f.to[0] - e.pos[0], f.to[1] - e.pos[2]) < 6),
		);
		if (free.length === 0) {
			const angle = this.host.rng() * Math.PI * 2;
			const d = 8 + this.host.rng() * 18;
			return [this.def.at[0] + Math.sin(angle) * d, this.def.at[1] + Math.cos(angle) * d];
		}
		const e = free[Math.floor(this.host.rng() * free.length)];
		const ahead = e.state === 'driving' ? e.speed * CONFIG.surprise.fireworks.flight : 0;
		return [e.pos[0] + Math.sin(e.yaw) * ahead, e.pos[2] + Math.cos(e.yaw) * ahead];
	}

	// --- Globe ---

	/** Rolls one lap of the ring against the traffic, and then leaves down one of the roads. */
	private rollGlobe(dt: number): void {
		const { wobble, speed, ring, radius, out } = CONFIG.surprise.globe;
		const body = this.main.body;
		if (this.age < wobble) return;
		if (this.stage === 0) {
			this.stage = 1;
			const p = this.host.player().pos;
			// It starts on the far side of the player, so there is time to get out of the way.
			this.angle = Math.atan2(this.def.at[0] - p[0], this.def.at[1] - p[2]);
			this.way = this.angle;
			body.setBodyType(DYNAMIC, true);
			body.setLinvel({ x: 0, y: 7, z: 0 }, true);
		}
		if (this.stage === 1) {
			this.reach = Math.min(ring, this.reach + speed * 1.1 * dt);
			if (this.reach >= ring) this.angle += (speed / ring) * dt;
			const quarter = Math.PI / 2;
			const road = Math.round(this.angle / quarter) * quarter;
			if (this.angle - this.way > Math.PI * 1.9 && Math.abs(this.angle - road) < 0.08) {
				this.angle = road;
				this.stage = 2;
			}
		} else {
			this.reach += speed * 1.2 * dt;
			if (this.reach > out) {
				this.state = 'done';
				body.setLinearDamping(0.7);
				body.setAngularDamping(0.7);
				return;
			}
		}
		const p = body.translation();
		const tx = this.def.at[0] + Math.sin(this.angle) * this.reach;
		const tz = this.def.at[1] + Math.cos(this.angle) * this.reach;
		let vx = (tx - p.x) * 7;
		let vz = (tz - p.z) * 7;
		const fast = Math.hypot(vx, vz);
		const most = speed * 1.7;
		if (fast > most) {
			vx *= most / fast;
			vz *= most / fast;
		}
		body.setLinvel({ x: vx, y: Math.min(7, body.linvel().y), z: vz }, true);
		body.setAngvel({ x: vz / radius, y: 0, z: -vx / radius }, true);
	}

	// --- Blimp ---

	private cruise(clock: number): Spot {
		const { circle, height, speed } = CONFIG.surprise.blimp;
		const a = (clock * speed) / circle;
		return { x: this.def.at[0] + Math.sin(a) * circle, y: height, z: this.def.at[1] + Math.cos(a) * circle, yaw: a + Math.PI / 2 };
	}

	private sinkBlimp(): void {
		const { fall, size, height, blast, spread } = CONFIG.surprise.blimp;
		const e = this.main;
		if (this.stage === 0) {
			this.stage = 1;
			const q = e.body.rotation();
			this.from = { x: e.pos[0], y: height, z: e.pos[2], yaw: 2 * Math.atan2(q.y, q.w) };
		}
		const t = Math.min(1, this.age / fall);
		const fx = Math.sin(this.from.yaw);
		const fz = Math.cos(this.from.yaw);
		const floor = size[1] * 0.36;
		// It keeps some of its speed, drops its nose, and turns a little.
		const x = this.from.x + fx * 6 * t;
		const z = this.from.z + fz * 6 * t;
		e.body.setNextKinematicTranslation({ x, y: height + (floor - height) * t * t, z });
		e.body.setNextKinematicRotation(turn(this.from.yaw + t * 0.5, Math.sin(t * Math.PI) * 0.45));
		if (t < 1) return;
		this.state = 'done';
		e.exploded = true;
		e.collider.setCollisionGroups(this.trigger.collider.collisionGroups());
		const yaw = this.from.yaw + 0.5;
		for (const d of [0, -spread, spread]) this.blast(x + Math.sin(yaw) * d, 1, z + Math.cos(yaw) * d, blast);
	}
}

/** A turn about the upright axis, and then a nod. */
function turn(yaw: number, pitch: number): { x: number; y: number; z: number; w: number } {
	const sy = Math.sin(yaw / 2);
	const cy = Math.cos(yaw / 2);
	const sp = Math.sin(pitch / 2);
	const cp = Math.cos(pitch / 2);
	return { x: cy * sp, y: sy * cp, z: -sy * sp, w: cy * cp };
}
