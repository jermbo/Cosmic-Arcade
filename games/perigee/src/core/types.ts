export type WorldId = 'ring' | 'temple';
export type Lane = -1 | 0 | 1;
/** 0 is the floor path. 1 is the ceiling path, where the runner is upside down. */
export type Side = 0 | 1;
export type Turn = 'left' | 'right';
export type Action = 'left' | 'right' | 'jump' | 'slide';
export type HazardKind = 'low' | 'high' | 'block' | 'ramp' | 'rail';
export type PowerId = 'magnet' | 'shield' | 'surge';
export type EndReason = 'caught' | 'fell' | 'wall';

/** A straight piece of the track. A corner ends one leg and starts the next. */
export interface Leg {
	id: number;
	start: number;
	end: number;
	x: number;
	z: number;
	/** Radians around the up axis. 0 faces -z. */
	yaw: number;
}

/** Something with a place on the track. */
export interface Placed {
	id: number;
	leg: Leg;
	side: Side;
	/** Meters from the start of the run. */
	at: number;
}

export interface Hazard extends Placed {
	kind: HazardKind;
	lane: Lane;
	end: number;
	isHit: boolean;
	/** Surge went through it. */
	isSmashed: boolean;
	/** The rules looked for a close call here already. */
	isJudged: boolean;
}

export interface Pickup extends Placed {
	kind: 'shard' | PowerId;
	across: number;
	height: number;
	isTaken: boolean;
}

/** A stretch of path with ground under it. */
export interface Span extends Placed {
	end: number;
}

export interface Gate extends Placed {
	isUsed: boolean;
}

export interface Corner extends Placed {
	turn: Turn;
	isDone: boolean;
}

/** A stretch of scenery beside the path. */
export interface Slot extends Placed {
	zone: number;
	variant: number;
}

export type RunEvent =
	| { type: 'lane' | 'jump' | 'slide' | 'land' | 'ramp' | 'rail' | 'flip' | 'fall' | 'unshield' | 'surgeEnd' }
	| { type: 'turn'; turn: Turn }
	| { type: 'shard'; pickup: Pickup }
	| { type: 'power'; power: PowerId }
	| { type: 'hit' | 'smash'; hazard: Hazard }
	| { type: 'close'; points: number }
	| { type: 'zone'; zone: number }
	| { type: 'over'; reason: EndReason };

/** What the run counts, for the goals and the end screen. */
export interface RunStats {
	distance: number;
	score: number;
	shards: number;
	closeCalls: number;
	jumps: number;
	slides: number;
	flips: number;
	corners: number;
	railMeters: number;
	powers: number;
	smashes: number;
	/** Seconds spent with the score at x3. */
	tripleSeconds: number;
}

export type PowerLevels = Record<PowerId, number>;

export interface Run {
	world: WorldId;
	random: () => number;
	levels: PowerLevels;
	seconds: number;
	/** Meters along the track. */
	at: number;
	speed: number;
	leg: Leg;
	lane: Lane;
	across: number;
	acrossSpeed: number;
	height: number;
	climbSpeed: number;
	isGrounded: boolean;
	isGrinding: boolean;
	isFalling: boolean;
	slideLeft: number;
	jumpWaiting: number;
	slideWaiting: number;
	turnWaiting: boolean;
	safeLeft: number;
	shakenLeft: number;
	side: Side;
	flips: number;
	/** 0 to 1 while gravity turns over. 1 is done. */
	flipShare: number;
	/** The last corner: 0 to 1 while the view swings around. */
	turnShare: number;
	lastTurn: Turn;
	danger: number;
	/** Seconds left of each power-up. A shield has no clock: 1 is on. */
	powers: Record<PowerId, number>;
	isOver: boolean;
	endReason: EndReason | null;
	stats: RunStats;
	/** When the last moves happened, to judge close calls. */
	lastLaneAt: number;
	lastLane: Lane;
	lastJumpAt: number;
	lastSlideAt: number;
	legs: Leg[];
	hazards: Hazard[];
	pickups: Pickup[];
	spans: Span[];
	gates: Gate[];
	corners: Corner[];
	slots: Slot[];
	plan: Plan;
	events: RunEvent[];
}

/** Where the track planner is. */
export interface Plan {
	leg: Leg;
	side: Side;
	nextRowAt: number;
	nextSlotAt: number;
	nextPowerAt: number;
	/** The next place where the planner looks ahead again. */
	checkAt: number;
	rows: number;
	specials: number;
	nextId: number;
}
