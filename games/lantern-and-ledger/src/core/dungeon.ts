/** Lays out a new ruin each day: ten rooms, and two more behind secret walls. */
import type { Random } from '../sculpt/random.ts';
import { HEADINGS, opposite, STEPS, type Heading } from './compass.ts';
import { findItem, type ItemId } from './items.ts';
import { MONSTER_IDS, monsterOf, type MonsterId } from './monsters.ts';

export type Wall = 'solid' | 'roots' | 'shrine' | 'home' | 'arch' | 'secret';

export interface Chest {
	side: Heading;
	items: ItemId[];
	isOpen: boolean;
}

export interface Foe {
	kind: MonsterId;
	health: number;
	loot: ItemId;
}

export interface Room {
	id: number;
	x: number;
	y: number;
	/** One wall for each heading. */
	walls: [Wall, Wall, Wall, Wall];
	/** A hall has a high vault. A crypt is low, with pillars. */
	shell: 'hall' | 'crypt';
	/** Daylight falls through a hole in the roof. */
	isOpenToSky: boolean;
	isSecret: boolean;
	isSeen: boolean;
	isShrineUsed: boolean;
	chest?: Chest;
	foe?: Foe;
}

export interface Dungeon {
	rooms: Room[];
	home: Room;
}

const SIZE = 5;
const MAIN_ROOMS = 10;
const SECRET_ROOMS = 2;
const FOES = 5;
const CHESTS = 4;
const LOOP_ODDS = 0.35;
const HOME_SPOT = { x: 2, y: 4 };

export function digDungeon(random: Random, day: number): Dungeon {
	// A secret room needs a free place next to the others. Nearly every layout has one.
	for (;;) {
		const dungeon = layRooms(random);
		if (!dungeon) continue;
		furnish(dungeon, random, day);
		return dungeon;
	}
}

export const roomAt = ({ rooms }: Dungeon, x: number, y: number) => rooms.find((room) => room.x === x && room.y === y);

export function neighbour(dungeon: Dungeon, room: Room, heading: Heading): Room | undefined {
	const [stepX, stepY] = STEPS[heading];
	return roomAt(dungeon, room.x + stepX, room.y + stepY);
}

/** Steps to each room through open arches. Rooms you cannot reach yet are missing. */
export function distancesFrom(dungeon: Dungeon, start: Room): Map<number, number> {
	const distances = new Map([[start.id, 0]]);
	const queue = [start];
	for (const room of queue) {
		for (const heading of HEADINGS) {
			if (room.walls[heading] !== 'arch') continue;
			const next = neighbour(dungeon, room, heading);
			if (!next || distances.has(next.id)) continue;
			distances.set(next.id, distances.get(room.id)! + 1);
			queue.push(next);
		}
	}
	return distances;
}

export function openWall(dungeon: Dungeon, room: Room, heading: Heading) {
	room.walls[heading] = 'arch';
	const behind = neighbour(dungeon, room, heading);
	if (behind) behind.walls[opposite(heading)] = 'arch';
}

function layRooms(random: Random): Dungeon | undefined {
	const home = makeRoom(0, HOME_SPOT.x, HOME_SPOT.y, random);
	home.walls[2] = 'home';
	home.shell = 'hall';
	home.isOpenToSky = true;
	const dungeon: Dungeon = { rooms: [home], home };

	while (dungeon.rooms.length < MAIN_ROOMS) {
		const spot = pickFreeSpot(dungeon, random, dungeon.rooms);
		if (!spot) return undefined;
		const room = addRoom(dungeon, spot, random);
		connect(spot.from, room, spot.heading, 'arch');
	}
	addLoops(dungeon, random);
	const mainRooms = [...dungeon.rooms];
	for (let count = 0; count < SECRET_ROOMS; count++) {
		const spot = pickFreeSpot(dungeon, random, mainRooms.slice(1));
		if (!spot) return undefined;
		const room = addRoom(dungeon, spot, random);
		room.isSecret = true;
		room.shell = 'crypt';
		room.isOpenToSky = false;
		connect(spot.from, room, spot.heading, 'secret');
	}
	return dungeon;
}

function makeRoom(id: number, x: number, y: number, random: Random): Room {
	const shell = random.chance(0.6) ? 'hall' : 'crypt';
	return {
		id, x, y, shell,
		walls: ['solid', 'solid', 'solid', 'solid'],
		isOpenToSky: shell === 'hall' && random.chance(0.4),
		isSecret: false, isSeen: false, isShrineUsed: false,
	};
}

interface Spot {
	from: Room;
	heading: Heading;
	x: number;
	y: number;
}

function pickFreeSpot(dungeon: Dungeon, random: Random, sources: Room[]): Spot | undefined {
	const spots = sources.flatMap((from) =>
		HEADINGS.map((heading) => ({ from, heading, x: from.x + STEPS[heading][0], y: from.y + STEPS[heading][1] })).filter(
			({ x, y, heading: way }) => x >= 0 && y >= 0 && x < SIZE && y < SIZE && from.walls[way] === 'solid' && !roomAt(dungeon, x, y),
		),
	);
	return spots.length ? random.pick(spots) : undefined;
}

function addRoom(dungeon: Dungeon, { x, y }: Spot, random: Random): Room {
	const room = makeRoom(dungeon.rooms.length, x, y, random);
	dungeon.rooms.push(room);
	return room;
}

function connect(from: Room, to: Room, heading: Heading, wall: Wall) {
	from.walls[heading] = wall;
	to.walls[opposite(heading)] = wall;
}

/** A few extra arches, so the ruin is not only dead ends. */
function addLoops(dungeon: Dungeon, random: Random) {
	for (const room of dungeon.rooms) {
		for (const heading of [0, 3] as const) {
			const next = neighbour(dungeon, room, heading);
			if (next && room.walls[heading] === 'solid' && random.chance(LOOP_ODDS)) connect(room, next, heading, 'arch');
		}
	}
}

function furnish(dungeon: Dungeon, random: Random, day: number) {
	const distances = distancesFrom(dungeon, dungeon.home);
	const isFar = (room: Room) => (distances.get(room.id) ?? 9) >= 2;
	const open = shuffle(dungeon.rooms.filter((room) => room !== dungeon.home && !room.isSecret), random);

	placeShrine(open, random);
	const chestRooms = open.filter(hasFreeWall).sort((a, b) => Number(isFar(b)) - Number(isFar(a))).slice(0, CHESTS);
	for (const room of chestRooms) room.chest = fillChest(room, random, [findItem(random, 1)]);
	for (const room of dungeon.rooms) if (room.isSecret) room.chest = fillChest(room, random, [findItem(random, 2), findItem(random, 1)]);

	const foeRooms = [...chestRooms, ...open.filter((room) => !chestRooms.includes(room) && isFar(room))].slice(0, FOES);
	foeRooms.forEach((room, index) => {
		const kind = MONSTER_IDS[(index + day) % MONSTER_IDS.length];
		const growth = Math.min(day - 1, 8);
		room.foe = { kind, health: monsterOf(kind).health + growth, loot: findItem(random, random.chance(0.3) ? 1 : 0) };
	});
	for (const room of dungeon.rooms) growRoots(room, random);
}

const freeWalls = (room: Room) => HEADINGS.filter((heading) => room.walls[heading] === 'solid' && room.chest?.side !== heading);
const hasFreeWall = (room: Room) => freeWalls(room).length > 0;

function placeShrine(rooms: Room[], random: Random) {
	const room = rooms.find((candidate) => candidate.shell === 'hall' && hasFreeWall(candidate)) ?? rooms.find(hasFreeWall);
	if (!room) return;
	room.shell = 'hall';
	room.isOpenToSky = true;
	room.walls[random.pick(freeWalls(room))] = 'shrine';
}

function fillChest(room: Room, random: Random, items: ItemId[]): Chest {
	return { side: random.pick(freeWalls(room)), items, isOpen: false };
}

function growRoots(room: Room, random: Random) {
	if (room.shell !== 'hall') return;
	const walls = freeWalls(room);
	if (walls.length && random.chance(0.6)) room.walls[random.pick(walls)] = 'roots';
}

function shuffle<Item>(list: Item[], random: Random): Item[] {
	return list.map((item) => ({ item, order: random.next() })).sort((a, b) => a.order - b.order).map(({ item }) => item);
}
