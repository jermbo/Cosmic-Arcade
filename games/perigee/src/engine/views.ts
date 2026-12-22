/** Shows one 3D object for each thing on the track, and reuses the objects that scroll out of sight. */
import * as THREE from 'three';
import { trackPoint } from '../core/track.ts';
import { LANE_WIDTH } from '../core/tuning.ts';
import type { Hazard, Leg, Run, Side } from '../core/types.ts';

export function placeAt(object: THREE.Object3D, leg: Leg, at: number, across = 0, height = 0, side: Side = 0) {
	const point = trackPoint(leg, at, across, height, side);
	object.position.set(point.x, point.y, point.z);
	object.rotation.set(0, point.yaw, point.roll, 'YXZ');
}

interface Item {
	id: number;
}

export class Views<Thing extends Item, Kind extends string> {
	private readonly shown = new Map<number, { view: THREE.Object3D; kind: Kind }>();
	private readonly spare = new Map<Kind, THREE.Object3D[]>();
	/** One model of each kind. All views are copies that share its shapes. */
	private readonly models = new Map<Kind, THREE.Object3D>();
	private readonly parent: THREE.Object3D;
	private readonly make: (kind: Kind) => THREE.Object3D;
	private readonly kindOf: (thing: Thing) => Kind;
	private readonly place: (view: THREE.Object3D, thing: Thing, run: Run) => void;

	constructor(
		parent: THREE.Object3D,
		make: (kind: Kind) => THREE.Object3D,
		kindOf: (thing: Thing) => Kind,
		place: (view: THREE.Object3D, thing: Thing, run: Run) => void,
	) {
		this.parent = parent;
		this.make = make;
		this.kindOf = kindOf;
		this.place = place;
	}

	/** Builds objects before the run, so nothing has to be built in the middle of play. */
	prepare(kinds: readonly Kind[], count: number) {
		for (const kind of kinds) for (let index = 0; index < count; index++) this.putAway(kind, this.build(kind));
	}

	show(things: readonly Thing[], run: Run) {
		const wanted = new Set(things.map((thing) => thing.id));
		for (const [id, { view, kind }] of this.shown) {
			if (wanted.has(id)) continue;
			this.putAway(kind, view);
			this.shown.delete(id);
		}
		for (const thing of things) this.place(this.viewOf(thing), thing, run);
	}

	/** A new run uses the same numbers for other things. */
	clear() {
		for (const { view, kind } of this.shown.values()) this.putAway(kind, view);
		this.shown.clear();
	}

	private viewOf(thing: Thing): THREE.Object3D {
		const known = this.shown.get(thing.id);
		if (known) return known.view;
		const kind = this.kindOf(thing);
		const view = this.spare.get(kind)?.pop() ?? this.build(kind);
		view.visible = true;
		this.shown.set(thing.id, { view, kind });
		return view;
	}

	private build(kind: Kind) {
		const view = this.modelOf(kind).clone();
		this.parent.add(view);
		return view;
	}

	private modelOf(kind: Kind): THREE.Object3D {
		const known = this.models.get(kind);
		if (known) return known;
		const model = this.make(kind);
		this.models.set(kind, model);
		return model;
	}

	private putAway(kind: Kind, view: THREE.Object3D) {
		view.visible = false;
		const pile = this.spare.get(kind);
		if (pile) pile.push(view);
		else this.spare.set(kind, [view]);
	}
}

/** Meters that a hazard moves out of the way for each meter that the runner is past it. */
const CLEARS_AWAY = { high: 1.5, block: -1.1 };

/** Puts a hazard on the path. Once the runner is past, beams swing up and blocks sink, so they never block the camera. */
export function placeHazard(view: THREE.Object3D, hazard: Hazard, run: Run) {
	const passed = run.leg === hazard.leg && run.side === hazard.side ? Math.max(0, run.at - (hazard.kind === 'block' ? hazard.end : hazard.at) - 0.4) : 0;
	const lift = hazard.kind === 'high' || hazard.kind === 'block' ? passed * CLEARS_AWAY[hazard.kind] : 0;
	placeAt(view, hazard.leg, hazard.at, hazard.lane * LANE_WIDTH, lift, hazard.side);
	view.visible = !hazard.isSmashed;
	const beam = hazard.kind === 'rail' ? view.getObjectByName('beam') : undefined;
	if (beam) beam.scale.z = hazard.end - hazard.at + beam.position.z;
}
