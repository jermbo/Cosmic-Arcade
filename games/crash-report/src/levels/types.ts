import type { CarId, VehicleKind } from '../config.ts';

/** A point on the ground: x, then z. North is -z, east is +x. */
export type Point = [number, number];

export type ThemeId = 'morning' | 'noon' | 'sunset' | 'dusk' | 'overcast' | 'night';

export interface RoadDef {
	a: Point;
	b: Point;
	/** Count of lanes, for the width and the painted lines. */
	lanes: number;
}

export interface RingDef {
	centre: Point;
	/** Radius of the middle of the ring road. */
	radius: number;
	lanes: number;
}

export interface LaneDef {
	/** The line that traffic follows. Two points make a straight lane. */
	path: Point[];
	/** A closed lane: traffic goes round and round. */
	loop?: boolean;
	speed: number;
	/**
	 * The style of the lane. The length of the list sets how busy it is. Each roll of the traffic
	 * uses at least the listed buses and tankers of the junction, on any of its lanes.
	 */
	vehicles: VehicleKind[];
	/** An empty lane until the first wreck. Then its vehicles drive in. */
	afterCrash?: boolean;
	/** With lights: the group of this lane (0 or 1) and where it stops. */
	phase?: 0 | 1;
	/** Distance from the start of the lane to the stop line. */
	stopAt?: number;
}

export interface ParkedDef {
	kind: VehicleKind;
	at: Point;
	/** Heading in degrees. 0 points to +z, 90 points to +x. */
	heading: number;
	/** The ice cream van. Some odd jobs ask the player to spare it. */
	vip?: boolean;
}

export interface BuildingDef {
	at: Point;
	/** Width (x), height, depth (z). */
	size: [number, number, number];
	heading?: number;
}

export type GoalDef =
	| { kind: 'money'; target: number }
	| { kind: 'chain'; target: number }
	| { kind: 'wrecks'; target: number }
	| { kind: 'bonus'; what: 'bus' | 'tanker' | 'barrel'; target: number };

/** What a run counts, for the odd jobs. */
export type FactId =
	| 'money'
	| 'chain'
	| 'wrecks'
	| 'bus'
	| 'tanker'
	| 'barrel'
	| 'breakers'
	/** 1 when the player set off the big surprise. */
	| 'surprise'
	/** Vehicles that the surprise itself hit, wrecked before or not. */
	| 'surpriseHits'
	/** Vehicles that were wrecked before the surprise went off. */
	| 'beforeSurprise'
	/** 1 when the ice cream van is wrecked. */
	| 'vip'
	| 'hopBus'
	| 'rammed'
	| 'slipped'
	/** The highest that a vehicle flew, in metres. */
	| 'height';

/** One rule of an odd job: a count to reach, a count to stay under, or the car to drive. */
export type JobRule = { atLeast: number; of: FactId } | { atMost: number; of: FactId } | { car: CarId };

/** A small, funny task. All of its rules must be true at the end of one run. */
export interface JobDef {
	text: string;
	/** Money, paid once. */
	pay: number;
	rules: JobRule[];
}

/** A thing for the roof of the car. The player gets it for all the odd jobs of a junction. */
export type TopperId = 'cone' | 'lights' | 'duck' | 'party' | 'globe' | 'crown';

export type SurpriseKind = 'train' | 'crane' | 'station' | 'fireworks' | 'globe' | 'blimp';

export interface SurpriseDef {
	kind: SurpriseKind;
	/** What the banner calls it, and what the player must hit. */
	name: string;
	hint: string;
	/** The thing to hit. Keep it off the lanes, or traffic hits it. */
	trigger: Point;
	/** The middle of the surprise: the crossing, the mast of the crane, the pumps, the stall, the plinth, the middle of the circle. */
	at: Point;
	/** The line of the track, the arm of the crane or the row of pumps, in degrees. */
	heading: number;
}

export interface LevelDef {
	id: string;
	name: string;
	/** One line of advice for the player. */
	hint: string;
	theme: ThemeId;
	/** Real seconds on the clock at the launch. `clock` in `config.ts` tells what adds time. */
	timeLimit: number;
	roads: RoadDef[];
	rings?: RingDef[];
	lanes: LaneDef[];
	/** Vehicles on the road, as a multiple of the lists. The default is in `config.ts`. */
	density?: number;
	/** Traffic lights: seconds of green for each group, and of all-red between. */
	lights?: { green: number; clear: number };
	parked?: ParkedDef[];
	barrels?: Point[];
	buildings: BuildingDef[];
	launch: {
		at: Point;
		heading: number;
		/** The player can aim this many degrees to each side. */
		arc: number;
		speed: number;
	};
	goals: GoalDef[];
	surprise: SurpriseDef;
	jobs: JobDef[];
	/** The reward for all the odd jobs. */
	topper: TopperId;
}
