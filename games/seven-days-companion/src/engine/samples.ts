// The sample bases. The ones with five hordes are in `journeys/`, and the ones with their own look are in `bases/`. Each one is a list of horde days, and each day goes on from the day before.
// To add one: write a function for each day, and put it in SAMPLES. The tests check that it stands and that zombies can walk it.
import { HALF, POLE } from '../config/blocks.ts';
import type { GameData } from '../config/blocks.ts';
import { barn } from './bases/barn.ts';
import { chimney } from './bases/chimney.ts';
import { coveredBridge } from './bases/covered-bridge.ts';
import { girders } from './bases/girders.ts';
import { lighthouse } from './bases/lighthouse.ts';
import { pagoda } from './bases/pagoda.ts';
import { pillbox } from './bases/pillbox.ts';
import { planB } from './bases/plan-b.ts';
import { porch } from './bases/porch.ts';
import { rocket } from './bases/rocket.ts';
import { saucer } from './bases/saucer.ts';
import { skull } from './bases/skull.ts';
import { treehouse } from './bases/treehouse.ts';
import { windmill } from './bases/windmill.ts';
import { ziggurat } from './bases/ziggurat.ts';
import { ark } from './journeys/ark.ts';
import { castle } from './journeys/castle.ts';
import { corkscrew } from './journeys/corkscrew.ts';
import { rings } from './journeys/rings.ts';
import { sinkhole } from './journeys/sinkhole.ts';
import { moveIndex, resizeGrid, roomierSize } from './grid.ts';
import { barWindow, COBBLESTONE, CONCRETE, LEGS, lowWall, platform, STEEL, WOOD } from './sample-kit.ts';
import type { Sample, SampleDay } from './sample-kit.ts';
import { Site } from './site.ts';
import type { Point } from './site.ts';

export type { Sample, SampleDay, SampleGroup } from './sample-kit.ts';

const box: Sample = {
	id: 'box',
	name: 'The box that grows',
	group: 'Early',
	about: 'Starts as a wood box for the first horde and ends as a fortress. Shows how little you need to add each week.',
	riff: 'Skip a day, and see how much more you must do at once. Or put the ramp at the back.',
	size: 41,
	days: [
		{
			day: 7,
			note: 'A wood box with a door, a ladder to the roof and spikes in front.',
			build(site) {
				site.material = WOOD;
				site.walls([-3, -3, 0], [3, 3, 2]);
				site.fill([-3, -3, 3], [3, 3, 3]);
				lowWall(site, 3, 4);
				barWindow(site, -2, -1, 3, 1);
				barWindow(site, 1, 2, 3, 1);
				site.clear([0, 3, 0], [0, 3, 1]);
				site.fit('door', [0, 3, 0], [0, 3, 1]);
				site.clear([-2, -2, 0], [-2, -2, 3]);
				site.fit('ladder', [-2, -2, 0], [-2, -2, 3]);
				site.fit('storage', [2, -2, 0]);
				site.fit('bed', [2, 0, 0]);
				site.fit('spikes', [-3, 5, 0], [3, 6, 0]);
			},
			spots: [{ name: 'Front window', at: [1, 2, 0] }, { name: 'Roof', at: [0, 1, 4] }],
		},
		{
			day: 14,
			note: 'Cobblestone walls, and a ramp to the roof. Now zombies come to you, and not to your door.',
			build(site) {
				site.upgrade(COBBLESTONE);
				site.fill([0, 3, 0], [0, 3, 2]);
				site.path([[0, 14, 0], [0, 4, 4], [0, 3, 4]]);
				site.fit('spikes', [-2, 7, 0], [2, 11, 0]);
			},
			spots: [{ name: 'Roof', at: [0, 0, 4] }],
		},
		{
			day: 21,
			note: 'A second floor. The ramp now leads around the whole house before it gets to you.',
			build(site) {
				site.walls([-3, -3, 4], [3, 3, 6]);
				site.fill([-3, -3, 7], [3, 3, 7]);
				lowWall(site, 3, 8);
				site.path([[0, 4, 4], [4, 4, 4], [4, -4, 4], [-4, -4, 4], [-4, 0, 4], [-3, 0, 4]]);
				for (const x of [-3, 3]) site.fill([x, 1, 5], [x, 2, 5], site.block(POLE));
				barWindow(site, -2, 2, 3, 5);
				barWindow(site, -1, 2, -3, 5);
				site.clear([-2, -2, 7]);
				site.fit('ladder', [-2, -2, 4], [-2, -2, 7]);
			},
			spots: [{ name: 'Second floor', at: [1, 0, 4] }, { name: 'New roof', at: [1, 3, 8] }],
		},
		{
			day: 28,
			note: 'Concrete everywhere, turrets on the roof and blade traps at the corners.',
			build(site) {
				site.upgrade(CONCRETE);
				for (const x of [-3, 3]) for (const y of [-3, 3]) {
					site.put([x, y, 8]);
					site.fit('turret', [x, y, 9], [x, y, 9], y > 0 ? 2 : 0);
				}
				for (const point of [[5, 5, 3], [5, -5, 3], [-5, -5, 3]] as Point[]) site.put(point);
				site.fill([4, 5, 3], [4, 5, 3]);
				site.fill([4, -5, 3], [4, -5, 3]);
				site.fill([-4, -5, 3], [-4, -5, 3]);
				site.fit('blade-trap', [5, 5, 4]);
				site.fit('blade-trap', [5, -5, 4]);
				site.fit('blade-trap', [-5, -5, 4]);
				site.fit('generator', [2, 2, 0]);
			},
			spots: [{ name: 'Second floor', at: [1, 0, 4] }, { name: 'New roof', at: [1, 3, 8] }],
		},
	],
};

const bunker: Sample = {
	id: 'bunker',
	name: 'Bunker with a hallway',
	group: 'Early',
	about: 'Zombies walk past your window on their way to the back door. You hit them through the bars the whole time.',
	riff: 'Move the back door to one side. Or make the hallway one turn longer.',
	size: 31,
	days: [
		{
			day: 7,
			note: 'A cobblestone room with a hallway around it. A plug on the right keeps the short way closed.',
			build(site) {
				site.material = COBBLESTONE;
				site.walls([-3, -2, 0], [3, 2, 2]);
				site.fill([-3, -2, 3], [3, 2, 3]);
				site.walls([-5, -4, 0], [5, 4, 2]);
				barWindow(site, -2, 2, 2, 1);
				barWindow(site, -2, 2, 2, 2);
				for (const y of [-1, 0, 1]) site.put([-3, y, 1], site.block(POLE));
				site.clear([5, 3, 0], [5, 3, 2]);
				site.fill([4, 0, 0], [4, 0, 2]);
				site.clear([0, -2, 0], [0, -2, 1]);
				site.fit('spikes', [-2, 3, 0], [2, 3, 0]);
				site.fit('storage', [2, -1, 0]);
			},
			spots: [{ name: 'Front window', at: [0, 1, 0] }],
		},
	],
};

const trench: Sample = {
	id: 'trench',
	name: 'Trench island',
	group: 'Early',
	about: 'A deep trench does the work of walls. Zombies fall in, walk around your island and come up one ramp.',
	riff: 'Dig two blocks deeper. Or put a tower on the island.',
	size: 31,
	days: [
		{
			day: 14,
			note: 'A trench 3 deep and 3 wide, an island in the middle and spikes on the bottom.',
			build(site) {
				site.material = COBBLESTONE;
				site.clear([-5, 3, -3], [5, 5, -1]);
				site.clear([-5, -5, -3], [5, -3, -1]);
				site.clear([-5, -2, -3], [-3, 2, -1]);
				site.clear([3, -2, -3], [5, 2, -1]);
				site.path([[-3, -3, -3], [1, -3, 0], [1, -2, 0]]);
				for (const x of [-2, 2]) site.fill([x, -2, 0], [x, 2, 1], site.block(POLE));
				site.fill([-2, 2, 0], [2, 2, 1], site.block(POLE));
				site.fill([-1, -2, 0], [0, -2, 1], site.block(POLE));
				site.fill([-2, -2, 2], [2, 2, 2]);
				site.fit('spikes', [-4, 3, -3], [4, 4, -3]);
				site.fit('storage', [-1, 1, 0]);
			},
			spots: [{ name: 'Island', at: [0, 0, 0] }],
		},
	],
};

/** The low wall of a tower has one opening, where the path comes in. */
function tower(site: Site, half: number, top: number) {
	platform(site, half, top);
	lowWall(site, half, top);
}

const TOWER_TOP = 14;
const towerSample: Sample = {
	id: 'tower',
	name: 'Tower with a ramp',
	group: 'Mid',
	about: 'One straight ramp to a platform 14 blocks up. A zombie you knock off falls the whole way. Grows over three hordes.',
	riff: 'Bend the ramp once, so they are longer in sight. Or make the platform wider.',
	size: 51,
	days: [
		{
			day: 21,
			note: 'A cobblestone platform on five pillars, with one open ramp.',
			build(site) {
				site.material = COBBLESTONE;
				tower(site, 4, TOWER_TOP);
				site.path([[0, 20, 0], [0, 5, TOWER_TOP], [0, 4, TOWER_TOP]]);
				site.fit('storage', [-3, -3, TOWER_TOP]);
			},
			spots: [{ name: 'Platform', at: [0, 1, TOWER_TOP] }],
		},
		{
			day: 28,
			note: 'Concrete, and plates around each leg. Five blocks must break now where one was enough.',
			build(site) {
				site.upgrade(CONCRETE);
				for (const leg of LEGS(4)) site.wrap(leg);
				site.fit('spikes', [-3, 9, 0], [3, 16, 0]);
			},
			spots: [{ name: 'Platform', at: [0, 1, TOWER_TOP] }],
		},
		{
			day: 35,
			note: 'A lookout on top to shoot from, and blade traps where the ramp comes in.',
			build(site) {
				for (const x of [-4, 4]) for (const y of [-4, 4]) site.fill([x, y, TOWER_TOP], [x, y, TOWER_TOP + 3]);
				site.fill([-4, -4, TOWER_TOP + 4], [4, 2, TOWER_TOP + 4]);
				site.clear([3, -3, TOWER_TOP + 4]);
				site.fit('ladder', [3, -3, TOWER_TOP], [3, -3, TOWER_TOP + 4]);
				site.fit('blade-trap', [-1, 3, TOWER_TOP]);
				site.fit('blade-trap', [1, 3, TOWER_TOP]);
				site.fit('turret', [-3, 1, TOWER_TOP + 5], [-3, 1, TOWER_TOP + 5], 2);
			},
			spots: [{ name: 'Platform', at: [0, 0, TOWER_TOP] }, { name: 'Lookout', at: [0, 2, TOWER_TOP + 5] }],
		},
	],
};

const bridge: Sample = {
	id: 'bridge',
	name: 'Bridge with a gap',
	group: 'Mid',
	about: 'Zombies have to jump one gap right in front of you. Hit them while they jump, and they fall 14 blocks.',
	riff: 'Leave out a second block. Or put a blade trap at the landing.',
	size: 51,
	days: [
		{
			day: 21,
			note: 'A concrete tower, a ramp at the side and a bridge with one block missing.',
			build(site) {
				site.material = CONCRETE;
				tower(site, 3, TOWER_TOP);
				site.path([[19, 12, 0], [0, 12, TOWER_TOP], [0, 3, TOWER_TOP]]);
				site.clear([0, 6, TOWER_TOP - 1]);
				for (const leg of LEGS(3)) site.wrap(leg);
				site.fit('spikes', [-2, 5, 0], [2, 8, 0]);
				site.fit('storage', [-2, -2, TOWER_TOP]);
			},
			spots: [{ name: 'At the gap', at: [0, 2, TOWER_TOP] }, { name: 'Side corner', at: [2, 2, TOWER_TOP] }],
		},
	],
};

const dropMaze: Sample = {
	id: 'drop-maze',
	name: 'Drop maze',
	group: 'Mid',
	about: 'A narrow path goes back and forth in front of you, 14 blocks up and with no sides. Each step is a chance to knock them off.',
	riff: 'Add two more rows. Or make the last row one block lower.',
	size: 51,
	days: [
		{
			day: 28,
			note: 'A ramp, three long rows with open sides, and a covered platform to shoot from.',
			build(site) {
				site.material = CONCRETE;
				site.fill([-4, -10, TOWER_TOP - 1], [4, -4, TOWER_TOP - 1]);
				for (const x of [-4, 4]) for (const y of [-10, -4]) site.fill([x, y, 0], [x, y, TOWER_TOP + 2]);
				site.fill([-4, -10, TOWER_TOP + 3], [4, -4, TOWER_TOP + 3]);
				site.walls([-4, -10, TOWER_TOP], [4, -4, TOWER_TOP], site.block(HALF));
				site.path([[-22, 14, 0], [-5, 14, TOWER_TOP], [12, 14, TOWER_TOP], [12, 8, TOWER_TOP], [-12, 8, TOWER_TOP], [-12, 2, TOWER_TOP], [0, 2, TOWER_TOP], [0, -4, TOWER_TOP]]);
				for (const x of [-4, 4]) for (const y of [-10, -4]) site.wrap([x, y, 0]);
				site.fit('spikes', [-10, 9, 0], [10, 10, 0]);
				site.fit('storage', [-3, -9, TOWER_TOP]);
			},
			spots: [{ name: 'Front edge', at: [2, -5, TOWER_TOP] }, { name: 'At the entrance', at: [0, -7, TOWER_TOP] }],
		},
	],
};

const steelMaze: Sample = {
	id: 'steel-maze',
	name: 'Steel maze',
	group: 'Late',
	about: 'On the ground, but nobody gets through steel. A long maze past traps and turrets, with you behind bars at the end.',
	riff: 'Swap the traps around. Or put one more turn in front of the bars.',
	size: 41,
	days: [
		{
			day: 42,
			note: 'Four long rows of steel walls, with spikes, electric fences, dart traps and two turrets.',
			build(site) {
				site.material = STEEL;
				site.walls([-9, -9, 0], [9, 9, 2]);
				site.fill([-8, 6, 0], [6, 6, 2]);
				site.fill([-6, 3, 0], [8, 3, 2]);
				site.fill([-8, 0, 0], [6, 0, 2]);
				site.fill([-8, -3, 0], [8, -3, 2]);
				site.clear([-9, 7, 0], [-9, 8, 2]);
				site.clear([-8, -3, 0], [-7, -3, 1]);
				for (const z of [1, 2]) barWindow(site, -5, 7, -3, z);
				site.fill([-9, -9, 3], [9, -3, 3]);
				site.fit('spikes', [-4, 7, 0], [4, 7, 0]);
				site.fit('electric-fence', [0, 4, 0], [0, 5, 0]);
				site.fit('electric-fence', [4, 1, 0], [4, 2, 0]);
				for (const x of [-2, 2]) site.put([x, 3, 1], 0);
				for (const x of [-2, 2]) site.fit('dart-trap', [x, 3, 1], [x, 3, 1], 2);
				site.fit('turret', [-5, -4, 4], [-5, -4, 4], 2);
				site.fit('turret', [5, -4, 4], [5, -4, 4], 2);
				site.fit('generator', [7, -7, 0]);
				site.fit('storage', [5, -7, 0]);
				site.clear([0, -8, 3]);
				site.fit('ladder', [0, -8, 0], [0, -8, 3]);
			},
			spots: [{ name: 'Behind the bars', at: [0, -4, 0] }, { name: 'On the roof', at: [0, -3, 4] }],
		},
	],
};

const KEEP_FLOOR = 10;
const fortress: Sample = {
	id: 'fortress',
	name: 'Fortress',
	group: 'Late',
	about: 'A keep 10 blocks up. The path circles it under your windows, and a tower on the roof covers the ramp. Grows over three hordes.',
	riff: 'Lead the path around twice. Or change the legs to one solid base.',
	size: 51,
	days: [
		{
			day: 35,
			note: 'The concrete keep on thick legs, with a ramp and a walk around it.',
			build(site) {
				site.material = CONCRETE;
				platform(site, 5, KEEP_FLOOR);
				site.walls([-5, -5, KEEP_FLOOR], [5, 5, KEEP_FLOOR + 2]);
				site.fill([-5, -5, KEEP_FLOOR + 3], [5, 5, KEEP_FLOOR + 3]);
				for (const y of [-5, 5]) barWindow(site, -3, 3, y, KEEP_FLOOR + 1);
				for (const x of [-5, 5]) site.fill([x, -3, KEEP_FLOOR + 1], [x, 3, KEEP_FLOOR + 1], site.block(POLE));
				site.path([[0, 19, 0], [0, 7, KEEP_FLOOR], [7, 7, KEEP_FLOOR], [7, -7, KEEP_FLOOR], [-7, -7, KEEP_FLOOR], [-7, 0, KEEP_FLOOR], [-5, 0, KEEP_FLOOR]]);
				for (const leg of LEGS(5)) site.wrap(leg);
				site.fit('storage', [3, -3, KEEP_FLOOR]);
				site.fit('workstation', [3, 3, KEEP_FLOOR]);
			},
			spots: [{ name: 'Hall', at: [0, 0, KEEP_FLOOR] }],
		},
		{
			day: 42,
			note: 'A tower on the roof as a second place to fight from, and a field of spikes under the walk.',
			build(site) {
				const roof = KEEP_FLOOR + 4;
				lowWall(site, 5, roof);
				for (const x of [-2, 2]) for (const y of [0, 4]) site.fill([x, y, roof], [x, y, roof + 2]);
				site.fill([-2, 0, roof + 3], [2, 4, roof + 3]);
				site.clear([4, 0, roof - 1]);
				site.fit('ladder', [4, 0, KEEP_FLOOR], [4, 0, roof - 1]);
				site.clear([1, 1, roof + 3]);
				site.fit('ladder', [1, 1, roof], [1, 1, roof + 3]);
				site.fit('spikes', [6, -6, 0], [8, 8, 0]);
				site.fit('spikes', [-8, -8, 0], [5, -7, 0]);
			},
			spots: [{ name: 'Hall', at: [0, 0, KEEP_FLOOR] }, { name: 'Roof tower', at: [0, 4, KEEP_FLOOR + 8] }],
		},
		{
			day: 49,
			note: 'Steel legs and walls, turrets at the corners, and traps along the walk.',
			build(site) {
				site.upgrade(STEEL, ([x, y, z]) => Math.max(Math.abs(x), Math.abs(y)) <= 6 && z <= KEEP_FLOOR + 3);
				const roof = KEEP_FLOOR + 4;
				for (const x of [-4, 4]) for (const y of [-4, 4]) site.fit('turret', [x, y, roof], [x, y, roof], y > 0 ? 2 : 0);
				for (const [x, y] of [[8, 7], [8, -7], [-8, -7]]) {
					site.put([x, y, KEEP_FLOOR - 1]);
					site.fit('blade-trap', [x, y, KEEP_FLOOR]);
				}
				site.fit('electric-fence', [7, 0, KEEP_FLOOR]);
				site.fit('electric-fence', [0, -7, KEEP_FLOOR]);
				site.fit('generator', [-3, -3, KEEP_FLOOR]);
				site.fit('battery', [-2, -3, KEEP_FLOOR]);
			},
			spots: [{ name: 'Hall', at: [0, 0, KEEP_FLOOR] }, { name: 'Roof tower', at: [0, 4, KEEP_FLOOR + 8] }],
		},
	],
};

export const SAMPLES: Sample[] = [
	...[box, bunker, trench, treehouse, barn, porch, coveredBridge, pillbox],
	...[towerSample, bridge, dropMaze, girders, chimney, windmill, lighthouse, planB],
	...[steelMaze, fortress, pagoda, ziggurat, rocket, skull, saucer],
	...[corkscrew, rings, ark, castle, sinkhole],
];

/** Builds all days of a sample. */
export function buildSample(id: string, data: GameData): SampleDay[] {
	const sample = SAMPLES.find((known) => known.id === id)!;
	const site = new Site(sample.size);
	return sample.days.map(({ day, note, build, spots }) => {
		build(site);
		const grid = site.finishDay(data, spots.map(({ at }) => at));
		const size = roomierSize(sample.size);
		return { day, note, grid: resizeGrid(grid, size).grid, spots: spots.map(({ name, at }) => ({ name, index: moveIndex(site.at(at), sample.size, size)! })), sides: sample.sides ?? [2] };
	});
}
