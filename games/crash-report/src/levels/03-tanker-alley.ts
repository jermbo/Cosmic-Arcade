import type { LevelDef } from './types.ts';

export const tankerAlley: LevelDef = {
	id: 'tanker-alley',
	name: 'Tanker Alley',
	hint: 'Fast traffic, no lights. A tanker blast wrecks everything near it.',
	theme: 'sunset',
	timeLimit: 25,
	roads: [
		{ a: [-125, 6.2], b: [125, 6.2], lanes: 3 },
		{ a: [-125, -6.2], b: [125, -6.2], lanes: 3 },
		{ a: [-56, 58], b: [-8, 12], lanes: 1 },
	],
	density: 2,
	lanes: [
		{ path: [[-115, 2.6], [115, 2.6]], speed: 18, vehicles: ['car', 'car', 'van', 'car', 'car'] },
		{ path: [[-115, 6.2], [115, 6.2]], speed: 15, vehicles: ['car', 'tanker', 'car', 'bus'] },
		{ path: [[-115, 9.8], [115, 9.8]], speed: 13, vehicles: ['van', 'car', 'car', 'van', 'car'] },
		{ path: [[115, -2.6], [-115, -2.6]], speed: 18, vehicles: ['car', 'van', 'car', 'car'] },
		{ path: [[115, -6.2], [-115, -6.2]], speed: 15, vehicles: ['tanker', 'car', 'car', 'van'] },
		{ path: [[115, -9.8], [-115, -9.8]], speed: 13, vehicles: ['car', 'bus', 'car', 'car', 'van'] },
	],
	barrels: [[6, 0], [7.2, 0], [-16, 0], [22, 0], [23.2, 0], [9, -13.2], [10.2, -13.4]],
	buildings: [
		{ at: [0, -26], size: [90, 5, 5] },
		{ at: [-70, -30], size: [34, 10, 16] },
		{ at: [72, -32], size: [36, 14, 18] },
		{ at: [18, 34], size: [40, 9, 22] },
		{ at: [78, 30], size: [30, 7, 18] },
		{ at: [-84, 26], size: [24, 12, 14] },
		{ at: [0, -50], size: [44, 18, 20] },
	],
	launch: { at: [-50, 52.3], heading: 133.8, arc: 20, speed: 31 },
	goals: [
		{ kind: 'money', target: 800000 },
		{ kind: 'chain', target: 35 },
		{ kind: 'bonus', what: 'tanker', target: 3 },
	],
	surprise: { kind: 'station', name: 'The gas station', hint: 'Hit the front pump to light the gas station.', trigger: [10, 15], at: [18, 17.4], heading: 90 },
	jobs: [
		{ text: 'Light the gas station before any wreck, then reach $300,000', pay: 300_000, rules: [{ atLeast: 300_000, of: 'money' }, { atLeast: 1, of: 'surprise' }, { atMost: 0, of: 'beforeSurprise' }] },
		{ text: 'Send a wreck 15 m into the air', pay: 300_000, rules: [{ atLeast: 15, of: 'height' }] },
		{ text: 'Take the Bruiser and ram 6 vehicles', pay: 500_000, rules: [{ car: 'bruiser' }, { atLeast: 6, of: 'rammed' }] },
	],
	topper: 'duck',
};
