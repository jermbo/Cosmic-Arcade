/** The figures of the monsters, and how they move in a fight. */
import * as THREE from 'three';
import type { MonsterId, MoveKind } from '../core/monsters.ts';
import { createKit, type Kit } from '../sculpt/kit.ts';
import { createRandom, type Random } from '../sculpt/random.ts';
import { forgeBearer } from './bearer.ts';
import { forgeHollow } from './hollow.ts';
import type { Materials } from './materials.ts';
import { growRootbound } from './rootbound.ts';

interface Sculpture {
	build: (body: Kit, arms: Kit, random: Random) => void;
	/** The height the arms turn round. */
	shoulder: number;
	size: number;
}

const SCULPTURES: Record<MonsterId, Sculpture> = {
	hollow: { build: forgeHollow, shoulder: 1.42, size: 1.14 },
	bearer: { build: forgeBearer, shoulder: 1.78, size: 1.1 },
	rootbound: { build: growRootbound, shoulder: 1.5, size: 1.12 },
};

/** How a figure stands while it gets ready. The player reads the next move from this. */
interface Pose {
	/** Turns the arms up, in radians. */
	lift: number;
	/** Leans the body back. */
	back: number;
	sink: number;
}

const REST: Pose = { lift: 0, back: 0, sink: 0 };
const POSES: Record<MoveKind, Pose> = {
	hit: { lift: 0.35, back: 0.03, sink: 0.02 },
	heavy: { lift: 1.75, back: 0.12, sink: 0 },
	brace: { lift: 0.12, back: -0.08, sink: 0.14 },
	douse: { lift: 0.55, back: 0.24, sink: -0.04 },
	mend: { lift: -0.15, back: -0.16, sink: 0.3 },
};
const FALL_SECONDS = 0.9;

export interface FoeFigure {
	object: THREE.Group;
	prepare(move?: MoveKind): void;
	lunge(): void;
	flinch(): void;
	fall(): void;
	update(yaw: number, time: number, seconds: number): void;
}

export type MakeFoe = (kind: MonsterId) => FoeFigure;

export function createFoeMaker(materials: Materials): MakeFoe {
	const carved = new Map<MonsterId, { body: THREE.Group; arms: THREE.Group }>();
	const carveOnce = (kind: MonsterId) => {
		const known = carved.get(kind);
		if (known) return known;
		const [body, arms] = [createKit(materials, 11), createKit(materials, 12)];
		SCULPTURES[kind].build(body, arms, createRandom(4127));
		const parts = { body: body.finish(), arms: arms.finish() };
		carved.set(kind, parts);
		return parts;
	};
	return (kind) => {
		const { body, arms } = carveOnce(kind);
		return animate(body.clone(), arms.clone(), SCULPTURES[kind]);
	};
}

function animate(body: THREE.Group, armShapes: THREE.Group, { shoulder, size }: Sculpture): FoeFigure {
	const object = new THREE.Group();
	const figure = new THREE.Group();
	const arms = new THREE.Group();
	arms.position.y = shoulder;
	armShapes.position.y = -shoulder;
	arms.add(armShapes);
	figure.add(body, arms);
	figure.scale.setScalar(size);
	object.add(figure);

	let wanted = REST;
	const pose = { ...REST };
	let reach = 0;
	let shake = 0;
	let fallen = -1;

	return {
		object,
		prepare: (move) => { wanted = move ? POSES[move] : REST; },
		lunge: () => { reach = 1; },
		flinch: () => { shake = 1; },
		fall: () => { fallen = 0; },
		update(yaw, time, seconds) {
			const ease = 1 - Math.exp(-6 * seconds);
			for (const part of ['lift', 'back', 'sink'] as const) pose[part] += (wanted[part] - pose[part]) * ease;
			reach = Math.max(0, reach - seconds * 2.6);
			shake = Math.max(0, shake - seconds * 3.2);
			const strike = Math.sin(reach * Math.PI);
			object.rotation.y = yaw;
			arms.rotation.x = -pose.lift + strike * 0.9 + Math.sin(time * 1.3) * 0.02;
			figure.rotation.x = -pose.back + strike * 0.22;
			figure.rotation.z = Math.sin(time * 41) * shake * 0.05 + Math.sin(time * 0.9) * 0.012;
			figure.position.set(Math.sin(time * 37) * shake * 0.05, -pose.sink + Math.sin(time * 1.3) * 0.008, strike * 0.95 - shake * 0.18);
			if (fallen < 0) return;
			fallen += seconds / FALL_SECONDS;
			figure.rotation.x = -(fallen ** 2) * 1.1;
			figure.position.y = -(fallen ** 2) * 1.3;
			object.visible = fallen < 1;
		},
	};
}
