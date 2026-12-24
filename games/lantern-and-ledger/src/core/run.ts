/** One day in the ruin: walking, searching, fighting, and the oil that pays for all of it. */
import type { Random } from '../sculpt/random.ts';
import { turned, type Heading } from './compass.ts';
import { digDungeon, distancesFrom, neighbour, openWall, type Dungeon, type Foe, type Room } from './dungeon.ts';
import type { ItemId } from './items.ts';
import { monsterOf, type Move } from './monsters.ts';

export const COST = { step: 4, search: 5, flare: 8, round: 1, shrine: 8 } as const;
export const BAG_SIZE = 6;
export const FULL_HEALTH = 26;
const TONIC_HEALS = 11;
const SHRINE_HEALS = 12;
const GUARD_LETS_THROUGH = 0.25;

export type FightAction = 'strike' | 'guard' | 'flare' | 'tonic';
/** How the day ended: on your own feet, without light, or carried. */
export type Ending = 'walked' | 'dark' | 'beaten';

export interface Fight {
	foe: Foe;
	fullHealth: number;
	move: Move;
	/** The next strike counts double. */
	isStaggered: boolean;
}

export interface Run {
	dungeon: Dungeon;
	room: Room;
	cameFrom: Room;
	heading: Heading;
	oil: number;
	fullOil: number;
	health: number;
	power: number;
	tonics: number;
	bag: ItemId[];
	/** Found, but the bag is full. The player picks what to leave. */
	offered: ItemId[];
	fight?: Fight;
	ending?: Ending;
	random: Random;
}

/** What happened, for the picture, the sound and the message line. */
export type RunEvent =
	| { kind: 'turned' | 'stepped' | 'blocked' | 'foundDoor' | 'foundNothing' | 'prayed' | 'opened' | 'retreated' | 'won' | 'drank' | 'flared' | 'guarded' | 'braced' | 'full' }
	| { kind: 'met'; foe: Foe }
	| { kind: 'found'; item: ItemId }
	| { kind: 'struck' | 'hurt' | 'doused' | 'mended'; amount: number; isBig?: boolean }
	| { kind: 'ended'; ending: Ending };

export interface RunGear {
	fullOil: number;
	power: number;
	tonics: number;
}

export function startRun(random: Random, day: number, { fullOil, power, tonics }: RunGear): Run {
	const dungeon = digDungeon(random, day);
	const run: Run = {
		dungeon, room: dungeon.home, cameFrom: dungeon.home, heading: 0, oil: fullOil, fullOil, power, tonics,
		health: FULL_HEALTH, bag: [], offered: [], random,
	};
	run.room.isSeen = true;
	run.heading = firstOpenHeading(run.room);
	return run;
}

const firstOpenHeading = (room: Room) => Math.max(0, room.walls.indexOf('arch')) as Heading;

// --- Walking --------------------------------------------------------------------

const isBusy = (run: Run) => Boolean(run.fight || run.ending || run.offered.length);

export function turn(run: Run, quarters: 1 | -1): RunEvent[] {
	if (isBusy(run)) return [];
	run.heading = turned(run.heading, quarters);
	return [{ kind: 'turned' }];
}

/** Walks one room forward, or backward without turning. */
export function step(run: Run, isBackward = false): RunEvent[] {
	if (isBusy(run)) return [];
	const way = isBackward ? turned(run.heading, 2) : run.heading;
	const next = run.room.walls[way] === 'arch' ? neighbour(run.dungeon, run.room, way) : undefined;
	if (!next) return [{ kind: 'blocked' }];
	// Nobody walks backward into a fight.
	if (isBackward && next.foe) return [{ kind: 'blocked' }];
	enter(run, next);
	const events: RunEvent[] = [{ kind: 'stepped' }, ...burn(run, COST.step)];
	if (run.ending || !next.foe) return events;
	run.fight = { foe: next.foe, fullHealth: next.foe.health, move: nextMove(run, next.foe), isStaggered: false };
	return [...events, { kind: 'met', foe: next.foe }];
}

function enter(run: Run, room: Room) {
	run.cameFrom = run.room;
	run.room = room;
	room.isSeen = true;
}

/** Uses oil. The day ends when it is gone. */
function burn(run: Run, amount: number): RunEvent[] {
	run.oil = Math.max(0, run.oil - amount);
	return run.oil === 0 ? end(run, 'dark') : [];
}

// --- Doing things -----------------------------------------------------------------

export type Chance = 'chest' | 'shrine' | 'home' | 'search' | 'walk';

/** What the main button does here. */
export function chanceHere(run: Run): Chance {
	const { room, heading } = run;
	if (room.chest?.side === heading && !room.chest.isOpen) return 'chest';
	const wall = room.walls[heading];
	if (wall === 'arch') return 'walk';
	if (wall === 'home') return 'home';
	if (wall === 'shrine' && !room.isShrineUsed) return 'shrine';
	return 'search';
}

/** The flame leans toward a wall with a room behind it. */
export const feelsDraught = (run: Run) => run.room.walls[run.heading] === 'secret';

export function act(run: Run): RunEvent[] {
	if (isBusy(run)) return [];
	switch (chanceHere(run)) {
		case 'walk': return step(run);
		case 'home': return end(run, 'walked');
		case 'chest': return openChest(run);
		case 'shrine': return pray(run);
		case 'search': return search(run);
	}
}

function search(run: Run): RunEvent[] {
	const isDoor = feelsDraught(run);
	if (isDoor) openWall(run.dungeon, run.room, run.heading);
	return [{ kind: isDoor ? 'foundDoor' : 'foundNothing' }, ...burn(run, COST.search)];
}

function openChest(run: Run): RunEvent[] {
	const chest = run.room.chest!;
	chest.isOpen = true;
	return [{ kind: 'opened' }, ...chest.items.flatMap((item) => take(run, item))];
}

function pray(run: Run): RunEvent[] {
	run.room.isShrineUsed = true;
	run.health = Math.min(FULL_HEALTH, run.health + SHRINE_HEALS);
	return [{ kind: 'prayed' }, ...burn(run, COST.shrine)];
}

function take(run: Run, item: ItemId): RunEvent[] {
	if (run.bag.length < BAG_SIZE) {
		run.bag.push(item);
		return [{ kind: 'found', item }];
	}
	run.offered.push(item);
	return [{ kind: 'found', item }, { kind: 'full' }];
}

/** Leaves one thing from the bag for the thing that was found. With no place given, the find stays behind. */
export function settleOffer(run: Run, bagPlace?: number) {
	const item = run.offered.shift();
	if (item && bagPlace !== undefined) run.bag[bagPlace] = item;
}

// --- Going home -------------------------------------------------------------------

export function stepsHome(run: Run): number {
	return distancesFrom(run.dungeon, run.room).get(run.dungeon.home.id) ?? 0;
}

export const oilHome = (run: Run) => stepsHome(run) * COST.step;

/** Goes home from any room. The way back burns oil too. With too little, you arrive in the dark. */
export function headHome(run: Run): RunEvent[] {
	if (isBusy(run)) return [];
	const cost = oilHome(run);
	const isEnough = run.oil > cost || cost === 0;
	run.oil = Math.max(0, run.oil - cost);
	return end(run, isEnough ? 'walked' : 'dark');
}

function end(run: Run, ending: Ending): RunEvent[] {
	run.ending = ending;
	run.fight = undefined;
	run.offered = [];
	const lost = { walked: 0, dark: Math.min(1, run.bag.length), beaten: Math.ceil(run.bag.length / 2) }[ending];
	for (let count = 0; count < lost; count++) run.bag.splice(Math.floor(run.random.next() * run.bag.length), 1);
	return [{ kind: 'ended', ending }];
}

// --- Fighting ---------------------------------------------------------------------

/** Never the same special move twice in a row, and a new foe never opens with a heavy blow. */
function nextMove(run: Run, foe: Foe, last?: Move): Move {
	const moves = monsterOf(foe.kind).moves.filter((move) => move.kind === 'hit' || (last && move.kind !== last.kind));
	return run.random.pick(moves);
}

export function fightRound(run: Run, action: FightAction): RunEvent[] {
	const { fight } = run;
	if (!fight || run.ending) return [];
	if (action === 'tonic' && run.tonics === 0) return [];
	if (action === 'flare' && run.oil <= COST.flare) return [];

	const events = playerActs(run, fight, action);
	if (fight.foe.health <= 0) return [...events, ...win(run, fight)];
	if (action !== 'flare') events.push(...foeActs(run, fight, action === 'guard'));
	if (run.health <= 0) return [...events, ...end(run, 'beaten')];
	if (run.ending) return events;
	fight.move = nextMove(run, fight.foe, fight.move);
	return [...events, ...burn(run, action === 'flare' ? COST.flare : COST.round)];
}

function playerActs(run: Run, fight: Fight, action: FightAction): RunEvent[] {
	switch (action) {
		case 'strike': return strike(run, fight);
		case 'tonic':
			run.tonics -= 1;
			run.health = Math.min(FULL_HEALTH, run.health + TONIC_HEALS);
			return [{ kind: 'drank' }];
		case 'flare': return [{ kind: 'flared' }];
		case 'guard': return [{ kind: 'guarded' }];
	}
}

function strike(run: Run, fight: Fight): RunEvent[] {
	const isBig = fight.isStaggered;
	const isBraced = fight.move.kind === 'brace';
	const amount = Math.ceil(run.power * (isBig ? 2 : 1) * (isBraced ? 0.5 : 1));
	fight.isStaggered = false;
	fight.foe.health = Math.max(0, fight.foe.health - amount);
	return [{ kind: 'struck', amount, isBig }];
}

function foeActs(run: Run, fight: Fight, isGuarding: boolean): RunEvent[] {
	const { kind, strength } = fight.move;
	const amount = isGuarding ? Math.floor(strength * GUARD_LETS_THROUGH) : strength;
	switch (kind) {
		case 'brace': return [{ kind: 'braced' }];
		case 'mend':
			fight.foe.health = Math.min(fight.fullHealth, fight.foe.health + strength);
			return [{ kind: 'mended', amount: strength }];
		case 'douse': return [{ kind: 'doused', amount }, ...burn(run, amount)];
		case 'heavy':
		case 'hit':
			// A heavy blow that lands on a guard throws the attacker off balance.
			if (kind === 'heavy' && isGuarding) fight.isStaggered = true;
			run.health = Math.max(0, run.health - amount);
			return [{ kind: 'hurt', amount, isBig: kind === 'heavy' }];
	}
}

function win(run: Run, { foe }: Fight): RunEvent[] {
	run.fight = undefined;
	run.room.foe = undefined;
	return [{ kind: 'won' }, ...take(run, foe.loot)];
}

/** Backs out to the room before. The foe gets its move, and keeps its wounds. */
export function retreat(run: Run): RunEvent[] {
	if (!run.fight) return [];
	const events = foeActs(run, run.fight, false);
	if (run.health <= 0) return [...events, ...end(run, 'beaten')];
	if (run.ending) return events;
	run.fight = undefined;
	enter(run, run.cameFrom);
	return [...events, { kind: 'retreated' }, ...burn(run, COST.step)];
}
