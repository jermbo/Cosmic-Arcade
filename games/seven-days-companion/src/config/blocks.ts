// The numbers and names of the game. Change or add things here.
// The player can change every number in the app, under "Block numbers".

export interface Material {
	name: string;
	color: string;
	/** What you add to get this material from the one before it. */
	addName: string;
	addCost: number;
	mass: number;
	/** How much mass a block can pass on to the block next to it. */
	sideSupport: number;
	hitPoints: number;
	/** What a zombie's route pays to go through one block. One step costs 1. */
	breakCost: number;
}

export interface GameData {
	materials: Material[];
	/** What a zombie's route pays to go through a door, storage or another fitting. */
	fittingBreakCost: number;
	/** How many empty blocks a zombie can jump across. */
	jumpGap: number;
	/** After a fall of this many blocks, a zombie hits what is near it. */
	rageFall: number;
	/** How far the player can hit with a club or a spear, in blocks. */
	meleeReach: number;
	/** A blood moon comes every this many days. */
	hordeEvery: number;
	/** The reach of each fitting, by its id. 0 means not known. */
	ranges: Record<string, number>;
}

export type NumberKey = 'mass' | 'sideSupport' | 'addCost' | 'hitPoints' | 'breakCost';

/** The numbers nobody has checked in the game yet. The app marks them. */
export const NOT_CONFIRMED: Record<NumberKey, number[]> = {
	mass: [],
	sideSupport: [3],
	addCost: [0],
	hitPoints: [0, 1, 2, 3],
	breakCost: [0, 1, 2, 3],
};

export const DEFAULT_DATA: GameData = {
	materials: [
		{ name: 'Wood', color: '#c98d4e', addName: 'Wood', addCost: 10, mass: 5, sideSupport: 40, hitPoints: 500, breakCost: 10 },
		{ name: 'Cobblestone', color: '#a39a86', addName: 'Cobblestone rocks', addCost: 10, mass: 10, sideSupport: 120, hitPoints: 1500, breakCost: 20 },
		{ name: 'Concrete', color: '#d3d6cd', addName: 'Concrete mix', addCost: 10, mass: 10, sideSupport: 120, hitPoints: 5000, breakCost: 50 },
		{ name: 'Steel', color: '#7c9bb5', addName: 'Forged steel', addCost: 10, mass: 20, sideSupport: 320, hitPoints: 10000, breakCost: 100 },
	],
	fittingBreakCost: 10,
	jumpGap: 1,
	rageFall: 10,
	meleeReach: 3,
	hordeEvery: 7,
	ranges: {},
};

/** How a shape is for a zombie's feet: a full block to walk on, or a low one to walk up. */
export interface Shape {
	name: string;
	plural: string;
	walk: 'full' | 'low';
	/** What the player sees over or past it. */
	sight: 'closed' | 'bars' | 'half' | 'slope' | 'plate';
}

/** The place in this list is saved in each design, so add new shapes at the end. */
export const SHAPES: Shape[] = [
	{ name: 'Block', plural: 'blocks', walk: 'full', sight: 'closed' },
	{ name: 'Ramp', plural: 'ramps', walk: 'low', sight: 'slope' },
	{ name: 'Stairs', plural: 'stairs', walk: 'low', sight: 'slope' },
	{ name: 'Pole', plural: 'poles', walk: 'full', sight: 'bars' },
	{ name: 'Half block', plural: 'half blocks', walk: 'low', sight: 'half' },
	// Thin to look at, but as strong as a full block. It stands against one side of its cell.
	{ name: 'Plate', plural: 'plates', walk: 'full', sight: 'plate' },
];

export const RAMP = 1;
export const POLE = 3;
export const HALF = 4;
export const PLATE = 5;

export interface Fitting {
	id: string;
	name: string;
	plural: string;
	color: string;
	group: 'home' | 'trap' | 'power';
	/** A zombie walks through it, climbs it, or must break it. */
	path: 'open' | 'climb' | 'closed';
	/** How many blocks high one of them is. */
	tall: number;
	/** It reaches further than its own block, so the player can give its range. */
	hasRange?: boolean;
}

/** The place in this list is saved in each design, so add new fittings at the end. */
export const FITTINGS: Fitting[] = [
	{ id: 'door', name: 'Door', plural: 'doors', color: '#8c4a2f', group: 'home', path: 'closed', tall: 2 },
	{ id: 'hatch', name: 'Hatch', plural: 'hatches', color: '#9b6a3c', group: 'home', path: 'closed', tall: 1 },
	{ id: 'ladder', name: 'Ladder', plural: 'ladders', color: '#d9a85c', group: 'home', path: 'climb', tall: 1 },
	{ id: 'storage', name: 'Storage', plural: 'storage boxes', color: '#b5713a', group: 'home', path: 'closed', tall: 1 },
	{ id: 'workstation', name: 'Workstation', plural: 'workstations', color: '#5e6b7a', group: 'home', path: 'closed', tall: 1 },
	{ id: 'bed', name: 'Bed', plural: 'beds', color: '#4f7f8c', group: 'home', path: 'closed', tall: 1 },
	{ id: 'spikes', name: 'Spikes', plural: 'spikes', color: '#b9a07a', group: 'trap', path: 'open', tall: 1 },
	{ id: 'turret', name: 'Turret', plural: 'turrets', color: '#6f7d4e', group: 'trap', path: 'closed', tall: 1, hasRange: true },
	{ id: 'dart-trap', name: 'Dart trap', plural: 'dart traps', color: '#7d6a94', group: 'trap', path: 'closed', tall: 1, hasRange: true },
	{ id: 'blade-trap', name: 'Blade trap', plural: 'blade traps', color: '#8f9aa3', group: 'trap', path: 'closed', tall: 1, hasRange: true },
	{ id: 'electric-fence', name: 'Electric fence', plural: 'electric fence posts', color: '#4a8fc2', group: 'trap', path: 'open', tall: 1 },
	{ id: 'generator', name: 'Generator', plural: 'generators', color: '#a3762b', group: 'power', path: 'closed', tall: 1 },
	{ id: 'battery', name: 'Battery bank', plural: 'battery banks', color: '#54616b', group: 'power', path: 'closed', tall: 1 },
	{ id: 'relay', name: 'Wire relay', plural: 'wire relays', color: '#c2b04a', group: 'power', path: 'open', tall: 1 },
	{ id: 'light', name: 'Light', plural: 'lights', color: '#e8d98a', group: 'power', path: 'open', tall: 1 },
];

export const SPIKES = FITTINGS.findIndex((fitting) => fitting.id === 'spikes');
export const DOOR = FITTINGS.findIndex((fitting) => fitting.id === 'door');
export const LADDER = FITTINGS.findIndex((fitting) => fitting.id === 'ladder');
