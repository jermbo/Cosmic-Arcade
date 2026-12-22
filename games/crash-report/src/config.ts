/**
 * Every tuning value of the game is here. Change a number to change the feel.
 * Distances are in metres, times in seconds, masses in tonnes.
 * A change here makes saved replays invalid, so they are dropped on load.
 */

export type VehicleKind = 'car' | 'van' | 'bus' | 'tanker';

export interface VehicleSpec {
	/** Width, height and length of the body. */
	size: [number, number, number];
	mass: number;
	/** Money for the first hit on this vehicle, before the multiplier. */
	value: number;
	/** A bonus vehicle counts for the bonus goals and shows a bigger pop-up. */
	bonus: boolean;
	/** True when the vehicle blows up a short time after it is wrecked. */
	explodes: boolean;
	label: string;
}

/** A blast: how far it reaches, how hard it pushes, and how much of that goes up. */
export interface BlastSpec {
	radius: number;
	impulse: number;
	lift: number;
}

export type CarId = 'boomer' | 'trickster' | 'hopper' | 'bruiser';
/** What the power button of a car does. The Boomer has none: its Crashbreaker charges again. */
export type PowerId = 'none' | 'traps' | 'hop' | 'ram';

export interface CarSpec {
	name: string;
	tagline: string;
	/** Money that it costs in the garage. */
	price: number;
	size: [number, number, number];
	mass: number;
	/** Launch speed, next to the speed of the junction. */
	speed: number;
	/** Turn speed on the drive in, next to `player.steerRate`. */
	steer: number;
	/** How fast the car goes where its nose points. Lower gives more drift. */
	grip: number;
	/** Strength of the push after the crash, next to `aftertouch.accel`. */
	push: number;
	/** Wrecks that the first Crashbreaker needs. The bar starts empty, so a bad first hit is not saved for free. */
	breakerStart: number;
	/** True when wrecks charge the Crashbreaker again. The other cars get one blast for each run. */
	breakerRecharges: boolean;
	power: PowerId;
	powerName: string;
	powerText: string;
}

export const CONFIG = {
	physics: {
		/** Fixed time step of the simulation. */
		step: 1 / 60,
		gravity: -18,
		/** Most steps the game runs in one frame, to stay safe after a long frame. */
		maxStepsPerFrame: 5,
		friction: 0.55,
		restitution: 0.18,
		wreckLinearDamping: 0.35,
		wreckAngularDamping: 0.6,
	},

	vehicles: {
		car: { size: [1.8, 1.25, 4.2], mass: 1.2, value: 1000, bonus: false, explodes: false, label: 'Car' },
		van: { size: [2.0, 2.0, 5.2], mass: 2.2, value: 1500, bonus: false, explodes: false, label: 'Van' },
		bus: { size: [2.5, 3.0, 10.5], mass: 6.5, value: 6000, bonus: true, explodes: false, label: 'Bus' },
		tanker: { size: [2.5, 3.0, 11.5], mass: 7.5, value: 8000, bonus: true, explodes: true, label: 'Tanker' },
	} satisfies Record<VehicleKind, VehicleSpec> as Record<VehicleKind, VehicleSpec>,

	player: {
		/** How fast the car reaches the launch speed. */
		launchAccel: 60,
		/** Steering during the drive in, in degrees per second. */
		steerRate: 95,
		/** How fast the wheels follow the input. Higher is sharper. */
		steerResponse: 12,
		/**
		 * Extra turn speed, in degrees per second, while the player steers to a vehicle that the car can hit.
		 * The car never turns by itself: with no steering it goes straight.
		 */
		assistRate: 42,
		/** The help only looks this far ahead, in metres, and this far to each side, in degrees. */
		assistRange: 38,
		assistAngle: 22,
		/** The drive in ends after this time even with no hit. */
		approachMaxTime: 4.2,
	},

	/** The cars of the garage. */
	cars: {
		boomer: {
			name: 'Boomer', tagline: 'The all-rounder that will not stay dead.', price: 0,
			size: [1.9, 1.2, 4.4], mass: 2.4, speed: 1, steer: 1, grip: 5.5, push: 1, breakerStart: 2, breakerRecharges: true,
			power: 'none', powerName: 'Recharge', powerText: 'Charges the Crashbreaker fast, again and again.',
		},
		trickster: {
			name: 'Trickster', tagline: 'Sets the party up before it arrives.', price: 3_000_000,
			size: [1.7, 1.15, 3.8], mass: 1.8, speed: 1.06, steer: 1.2, grip: 6.5, push: 1.1, breakerStart: 3, breakerRecharges: false,
			power: 'traps', powerName: 'Traps', powerText: 'Throws a barrel, an oil slick and one more barrel ahead.',
		},
		hopper: {
			name: 'Hopper', tagline: 'Any car on the road is the next ride.', price: 10_000_000,
			size: [1.6, 1.25, 3.5], mass: 1.5, speed: 1.15, steer: 1.1, grip: 6, push: 1, breakerStart: 3, breakerRecharges: false,
			power: 'hop', powerName: 'Hop', powerText: 'After a crash, jumps into a moving car. Wrecks charge it again.',
		},
		bruiser: {
			name: 'Bruiser', tagline: 'Roads are a suggestion. So are cars.', price: 25_000_000,
			size: [2.4, 2.3, 6], mass: 6, speed: 0.88, steer: 0.7, grip: 4.2, push: 0.8, breakerStart: 3, breakerRecharges: false,
			power: 'ram', powerName: 'Ram', powerText: 'A short boost that goes straight through traffic. Wrecks charge it again.',
		},
	} satisfies Record<CarId, CarSpec> as Record<CarId, CarSpec>,

	powers: {
		traps: {
			load: ['barrel', 'oil', 'barrel'] as ('barrel' | 'oil')[],
			cooldown: 0.25,
			/** Speed of a thrown barrel, on top of the speed of the car, and its upward speed. */
			throwSpeed: 20,
			throwUp: 5,
			/** A thrown barrel blows up after this time. */
			fuse: 1,
			/** The oil lands on the first traffic lane ahead, up to this far. With no lane it lands at `oilAheadCrash`. */
			oilReach: 75,
			oilAheadCrash: 12,
			oilRadius: 5,
			oilTime: 9,
			/** Sideways speed and spin that the oil gives to a vehicle. */
			oilSlide: 8,
			oilSpin: 5,
		},
		hop: {
			range: 45,
			/** The new car is yours to drive for this long, or until it hits something. */
			maxTime: 2.6,
			wrecksToFill: 5,
			wrecksToFillMore: 1,
			/** The blast of the car that the player leaves. */
			blast: { radius: 9, impulse: 17, lift: 0.6 },
		},
		ram: {
			time: 0.9,
			/** Speed on the drive in, next to the launch speed, and speed after the crash in m/s. */
			driveBoost: 1.35,
			crashSpeed: 30,
			/** Upward and sideways speed of what it hits. */
			throwUp: 6,
			throwSide: 8,
			wrecksToFill: 6,
			wrecksToFillMore: 2,
		},
	},

	/** Money and the garage. */
	garage: {
		/** While this is on, each car is free to drive. New saves start with this value. Seven taps on the game name show the switch in the garage. */
		testMode: false,
	},

	aim: {
		/** Aim speed with keys or a stick, in degrees per second. */
		keyRate: 45,
		/** After the keys, the mouse takes the aim again when it has moved this far, in pixels. */
		mouseWake: 12,
	},

	traffic: {
		laneWidth: 3.6,
		accel: 7,
		brake: 14,
		/** Gap that a car keeps to the car in front when both are stopped. */
		minGap: 2.2,
		/** How hard a car is pulled back to the centre of its lane. */
		laneHold: 5,
		/** Vehicles on the road, as a multiple of the count in the junction file. */
		density: 1.8,
		/** The real count is this much more or less, from one roll to the next. */
		densitySpread: 0.15,
		/** Extra buses and tankers that a roll can add, as a share of the count in the junction file. */
		extraBonus: 0.6,
		/** Smallest and largest share of an even gap between two vehicles. Far apart gives clumps and holes. */
		gapSpread: [0.35, 1.65] as [number, number],
		/** Each driver goes at the speed of the lane times a value in this range. */
		pace: [0.88, 1.2] as [number, number],
		/** Vehicles that wait outside and drive in after the first hit, as a share of the count on the road. */
		reserve: 0.7,
		/** Mean distance between the vehicles that drive in after the first hit. */
		reserveGap: 17,
		/** Traffic speeds up by this much after the first hit. */
		crashSpeed: 1.15,
		/** Below this closing speed, in m/s, traffic that touches a wreck stops and is not wrecked. The player always wrecks what they touch. */
		bumpSpeed: 6,
		/** Share of the drivers that do not brake for a wreck. The others stop and make a queue. */
		reckless: 0.08,
		/** Distance that a driver who brakes keeps to a wreck. */
		wreckGap: 3.5,
	},

	damage: {
		/** Contact force that wrecks a vehicle. Below it, the hit is ignored. */
		wreckForce: 55,
		/** Contact force that counts as the first hit of the player car on a wall or a barrel. Any touch of a vehicle counts. */
		playerHitForce: 25,
		/** Contact force that sets off a barrel. */
		barrelForce: 30,
		/** Contact force of a "big" hit: it gives a hit pause and more debris. */
		bigForce: 520,
		/** Contact force that sets any car or van on fire. */
		igniteForce: 900,
		/** Extra money for a hard hit on a wreck: force times this value. */
		impactMoneyPerForce: 0.5,
		/** Shortest time between two paid impacts on the same vehicle. */
		impactCooldown: 0.5,
		/** Most money one extra impact can pay, before the multiplier. */
		impactMoneyMax: 600,
	},

	score: {
		/** A new wreck must come within this time to keep the chain. */
		chainWindow: 4,
		maxMultiplier: 12,
		barrelValue: 2500,
		/** Money for each vehicle that the Crashbreaker blast throws. */
		breakerBonus: 500,
	},

	aftertouch: {
		/** Seconds of real time in the meter. */
		meter: 3,
		/** Seconds that each new wreck puts back in the meter. */
		refill: 0.25,
		timeScale: 0.36,
		/** Push on the car, as acceleration in m/s². */
		accel: 52,
		/** Upward part of the push. It takes weight off the road, so the wreck slides. */
		lift: 4,
		/** The push does not speed the car up past this, in m/s. */
		maxSpeed: 19,
		/** Share of the push that is left when the meter is empty. There is no slow motion then. */
		emptyPush: 0.15,
		/** Small spin added by the push, so the car reacts. */
		spin: 2.5,
	},

	breaker: {
		radius: 13,
		/** Speed change of a 1 tonne body at the centre of the blast. */
		impulse: 30,
		lift: 0.55,
		/** Upward speed that the player car gets. */
		selfJump: 8,
		/** Speed that the player car gets in the direction of the push. */
		selfPush: 11,
		/** Wrecks that fill the bar again after a blast, and how many more each time. */
		wrecksToFill: 6,
		wrecksToFillMore: 2,
	},

	/**
	 * What the player hits is link 0. What that sets off is link 1, and so on.
	 * Each link is weaker, so a chain dies out unless the player feeds it.
	 */
	links: {
		/** Radius and force of each next blast, next to the one before. 1 means that blasts never get weaker. */
		fade: 0.75,
		/** A blast never gets smaller than this share of its full size. */
		smallest: 0.4,
	},

	barrel: {
		radius: 9,
		impulse: 17,
		lift: 0.6,
		mass: 0.25,
		/** Delay of a barrel that another blast sets off: base plus per metre. */
		fuseBase: 0.1,
		fusePerMetre: 0.022,
	},

	tanker: {
		radius: 14,
		impulse: 26,
		lift: 0.6,
		fuse: 0.7,
	},

	/** Cars and vans that catch fire when they are wrecked, and then blow up. */
	carFire: {
		/** Share of the cars and vans that do this. */
		share: 0.14,
		radius: 8.5,
		impulse: 15,
		lift: 0.6,
		fuse: 1.3,
	},

	/**
	 * The clock of a run. It counts real seconds, so slow motion does not stretch it.
	 * Each junction sets its start value (`timeLimit`). Only the things below add time or hold it.
	 * A value of 0 turns that one off.
	 */
	clock: {
		/** Seconds that each thing adds. */
		add: {
			/** A bus or a tanker is wrecked. */
			bonusWreck: 1.5,
			/** The chain reaches a multiple of `chainStep`. */
			chain: 1,
			/** The player sets off the Crashbreaker. */
			breaker: 1.5,
			/** The player sets off the big surprise. */
			surprise: 2.5,
		},
		chainStep: 10,
		/** The most seconds that one run can add in total. */
		maxAdded: 10,
		/** The clock stands still for this long at the first hit, while the camera swings. */
		holdAtFirstHit: 0.8,
		/** At zero, the run waits up to this long for a burning wreck to blow up. */
		waitForFire: 2,
	},

	/** The big surprise of each junction. The player sets it off, once in each run. */
	surprise: {
		/** Money for setting it off, before the multiplier. */
		value: 10_000,
		triggerSize: [1.5, 2.2, 1.5] as [number, number, number],
		triggerMass: 1.4,
		/** A wreck that flies into the trigger faster than this, in m/s, sets it off too. */
		wreckSpeed: 6,
		/** It is over after this time, whatever happens. */
		longest: 14,
		train: {
			/** Seconds between the horn and the first wagon. */
			horn: 0.5,
			speed: 40,
			wagons: 3,
			size: [3, 3.6, 13] as [number, number, number],
			spacing: 14,
			/** Distance from the crossing to each tunnel, and the size of a tunnel. */
			tunnelAt: 74,
			tunnelSize: [9, 7.5, 18] as [number, number, number],
			throwUp: 9,
		},
		crane: {
			height: 20,
			size: [3, 3, 9] as [number, number, number],
			/** The load goes to and fro between these distances from the mast, at this pace. */
			reach: [12, 36] as [number, number],
			swing: 0.55,
			delay: 0.3,
			/** Speed at which the load starts to fall. */
			fall: 12,
			blast: { radius: 15, impulse: 26, lift: 0.8 },
		},
		station: {
			canopy: [8, 0.5, 14] as [number, number, number],
			canopyY: 4.8,
			/** The blasts, one after the other: the time, the place along the pumps, and the size. */
			steps: [
				{ at: 0.35, along: -5, blast: { radius: 11, impulse: 18, lift: 0.6 } },
				{ at: 0.8, along: 5, blast: { radius: 13, impulse: 21, lift: 0.6 } },
				{ at: 1.45, along: 0, blast: { radius: 21, impulse: 32, lift: 0.7 } },
			],
		},
		fireworks: {
			count: 12,
			delay: 0.4,
			gap: 0.2,
			flight: 0.85,
			/** Height of the flight, and how far a rocket looks for a vehicle. */
			arc: 7,
			range: 48,
			blast: { radius: 6.5, impulse: 13, lift: 0.7 },
		},
		globe: {
			radius: 3,
			plinth: [5, 2.2, 5] as [number, number, number],
			wobble: 0.5,
			speed: 19,
			/** Radius of the lap, and how far down the road it goes after that. */
			ring: 16,
			out: 58,
			throwUp: 7,
		},
		blimp: {
			size: [6, 6, 19] as [number, number, number],
			height: 25,
			circle: 14,
			speed: 5,
			fall: 1.6,
			/** Three blasts along its length, this far apart. */
			spread: 7,
			blast: { radius: 15, impulse: 25, lift: 0.7 },
		},
	},

	/** The Evening News. Times are in real seconds, frames are steps of the sim. */
	news: {
		/** How long the studio shows, at least, and when Connie starts to talk. */
		studio: 3,
		voiceAt: 0.9,
		/** How long the stripes need to cover the picture. */
		cover: 0.32,
		/** Work in each frame, in milliseconds, to bring the replay to the next moment. */
		workMs: 9,
		/** Speed of a moment, and its slow part around the key frame. */
		pace: 0.9,
		slow: 0.32,
		slowBefore: 8,
		slowAfter: 22,
		/** A moment never plays longer than this. */
		longest: 4,
		/** In a run, the camera leans to the surprise for this long. */
		surpriseLook: 1.6,
	},

	run: {
		/** The run ends this many real seconds after the last hit. */
		settleTime: 3.5,
		/** The same, while a Crashbreaker is ready or not earned yet. A bad first hit then still leaves time for a comeback. */
		settleTimeArmed: 6,
		/** The warning bar shows for this long before the end. */
		settleWarn: 2,
		/** Wait between the end of the run and the results screen. */
		resultsDelay: 1.3,
		/** A body below this height is out of the world. */
		killY: -12,
	},

	feel: {
		hitPause: 0.075,
		bigHitPause: 0.13,
		hitPauseCooldown: 0.4,
		/** Slow motion at the first impact. */
		impactTimeScale: 0.16,
		impactCamTime: 0.8,
		/** Slow motion after a blast. */
		blastTimeScale: 0.3,
		blastSlowTime: 0.5,
		shakeDecay: 1.7,
		shakeMax: 1.1,
		shakeAngle: 0.035,
	},

	camera: {
		fov: 55,
		approachFov: 72,
		aimBack: 17,
		aimHeight: 14,
		aimLookAhead: 36,
		chaseBack: 8.5,
		chaseHeight: 3.4,
		/** Distance and height of the camera after the crash. */
		crashRadius: 21,
		crashHeight: 12,
		/** It moves back when the wrecks are spread out, but never past these. */
		crashRadiusMax: 32,
		crashHeightMax: 21,
		/** What the camera looks at: 1 is only the player car, 0 is only the last wrecks. */
		followPlayer: 0.85,
		/** How fast the camera catches up with the car. Higher is tighter. */
		followSpeed: 7,
		/** Orbit speed of the crash camera, in radians per second. */
		orbitSpeed: 0.05,
		/** Angle that the camera swings at the first impact, in radians. */
		impactSwing: 0.8,
		impactRadius: 13,
		impactHeight: 4.5,
	},

	audio: {
		master: 0.8,
		sfx: 0.9,
		music: 0.5,
	},
};

export type Config = typeof CONFIG;
