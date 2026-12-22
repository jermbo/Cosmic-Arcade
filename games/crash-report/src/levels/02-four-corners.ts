import type { LevelDef } from './types.ts';

export const fourCorners: LevelDef = {
	id: 'four-corners',
	name: 'Four Corners',
	hint: 'Watch the lights. Go when the cross traffic has green.',
	theme: 'noon',
	timeLimit: 22,
	roads: [
		{ a: [-110, 0], b: [110, 0], lanes: 4 },
		{ a: [0, 105], b: [0, -105], lanes: 2 },
		{ a: [5.4, 75], b: [5.4, 7], lanes: 1 },
	],
	lights: { green: 7, clear: 2.5 },
	density: 2.3,
	lanes: [
		{ path: [[-100, 1.8], [100, 1.8]], speed: 13, vehicles: ['car', 'car', 'van', 'car'], phase: 0, stopAt: 94 },
		{ path: [[-100, 5.4], [100, 5.4]], speed: 12, vehicles: ['van', 'car', 'bus', 'car'], phase: 0, stopAt: 94 },
		{ path: [[100, -1.8], [-100, -1.8]], speed: 13, vehicles: ['car', 'van', 'car', 'car'], phase: 0, stopAt: 90.5 },
		{ path: [[100, -5.4], [-100, -5.4]], speed: 12, vehicles: ['car', 'bus', 'car'], phase: 0, stopAt: 90.5 },
		{ path: [[1.8, 95], [1.8, -95]], speed: 11, vehicles: ['car', 'car', 'van'], phase: 1, stopAt: 85.5 },
		{ path: [[-1.8, -95], [-1.8, 95]], speed: 11, vehicles: ['car', 'van', 'car'], phase: 1, stopAt: 85.5 },
	],
	barrels: [[-9.5, -10], [-10.6, -9.2], [-9.8, -11.2], [11, 10.5]],
	parked: [
		{ kind: 'van', at: [-14, -10.2], heading: 90 },
		{ kind: 'car', at: [16, 10.4], heading: 270 },
	],
	buildings: [
		{ at: [-26, -27], size: [26, 12, 26] },
		{ at: [24, -27], size: [22, 8, 26] },
		{ at: [-26, 28], size: [26, 7, 28] },
		{ at: [28, 30], size: [26, 15, 30] },
		{ at: [-64, -24], size: [30, 6, 18] },
		{ at: [66, -22], size: [30, 10, 16] },
		{ at: [-66, 24], size: [28, 9, 18] },
		{ at: [68, 24], size: [26, 6, 18] },
	],
	launch: { at: [5.4, 64], heading: 180, arc: 20, speed: 29 },
	goals: [
		{ kind: 'money', target: 300000 },
		{ kind: 'chain', target: 18 },
		{ kind: 'bonus', what: 'bus', target: 2 },
	],
	surprise: { kind: 'crane', name: 'The crane', hint: 'Hit the winch to drop the load of the crane.', trigger: [-10.8, 10.6], at: [15, -18], heading: -39.8 },
	jobs: [
		{ text: 'Wreck 2 buses without the Crashbreaker', pay: 200_000, rules: [{ atLeast: 2, of: 'bus' }, { atMost: 0, of: 'breakers' }] },
		{ text: 'Drop the load on 4 vehicles', pay: 200_000, rules: [{ atLeast: 4, of: 'surpriseHits' }] },
		{ text: 'Take the Hopper and hop into a bus', pay: 300_000, rules: [{ car: 'hopper' }, { atLeast: 1, of: 'hopBus' }] },
	],
	topper: 'lights',
};
