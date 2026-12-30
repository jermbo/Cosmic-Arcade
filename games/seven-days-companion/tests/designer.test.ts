// The jobs of a base: rooms on stilts, windows and torches, hallways, and places to fight from.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DEFAULT_DATA, DOOR, FITTINGS, LADDER, TORCH } from '../src/config/blocks.ts';
import { hallBetween } from '../src/engine/build/hall.ts';
import { isDecoration, roomAround } from '../src/engine/build/decoration.ts';
import { lineRecipe, recipeOf } from '../src/engine/build/hand.ts';
import type { Hand } from '../src/engine/build/hand.ts';
import type { Bend } from '../src/engine/build/lane.ts';
import { moved, onStilts, resized, stiltsOf, turned } from '../src/engine/build/live.ts';
import { reopen } from '../src/engine/build/pick-up.ts';
import { fitBox, STYLES } from '../src/engine/build/recipe.ts';
import type { Fit, Kind, Recipe } from '../src/engine/build/recipe.ts';
import { readParts, writeParts } from '../src/engine/build/save-parts.ts';
import { middleOf, standAt, standBeside, standBy } from '../src/engine/build/stand.ts';
import { NO_CELLS, noParts, settled } from '../src/engine/build/world.ts';
import type { Live, Rider, World } from '../src/engine/build/world.ts';
import { block, fitting, fittingOf, isBlock, isFitting, isThing } from '../src/engine/cell.ts';
import { GROUND, indexOf, newGrid, spotOf } from '../src/engine/grid.ts';
import { isLow } from '../src/engine/orient.ts';
import { reportSpot } from '../src/engine/spots.ts';
import { findFalling } from '../src/engine/stability.ts';

const SIZE = 41;
const at = (x: number, y: number, z = 0) => indexOf(SIZE, x, y, GROUND + z);
const bend = (x: number, y: number, z = 0): Bend => ({ x, y, z: GROUND + z });
const hand: Hand = { held: { kind: 'room' }, cell: block(1), turn: 0, isHollow: false, edge: 'open', hallEdge: 'walls', wallHeight: 3, rampWidth: 1, pitDepth: 3, styleOf: (kind: Kind) => STYLES[kind]?.[0].value ?? '' };

const emptyWorld = (): World => {
	const grid = newGrid(SIZE);
	return { grid, ...noParts(grid) };
};
const live = (id: number, recipe: Recipe, more: Partial<Live> = {}): Live => ({ id, recipe, riders: [], host: null, fit: 'top' as Fit, supports: NO_CELLS, source: null, ...more });
const put = (world: World, id: number, recipe: Recipe, more: Partial<Live> = {}): World => settled({ world, live: live(id, recipe, more) });
const roomAt = (x: number, y: number, z = 0) => recipeOf(hand, 'room', { x0: x, y0: y, z0: GROUND + z, x1: x + 4, y1: y + 4, z1: GROUND + z + 3 });
const hallLike = (more: Partial<Recipe> = {}) => recipeOf(hand, 'hall', { x0: 0, y0: 0, z0: 0, x1: 0, y1: 0, z1: 0 }, { points: [{ x: 0, y: 0, z: 0 }], width: 1, edge: 'walls', ...more });
const amountOf = ({ grid }: World, kind: number) => grid.cells.reduce((sum, cell) => sum + Number(isFitting(cell) && fittingOf(cell) === kind), 0);
const isSame = (a: World, b: World) => a.grid.cells.every((cell, index) => cell === b.grid.cells[index]);

/** True when a person can go from one cell to the other without a jump, a fall or a door in the way. */
function canWalk({ grid }: World, from: number, to: number): boolean {
	const layer = SIZE * SIZE;
	const { cells } = grid;
	const isStep = (index: number) => isBlock(cells[index]) && isLow(cells[index]);
	const isFree = (index: number) => !isThing(cells[index]) || (isFitting(cells[index]) && fittingOf(cells[index]) === DOOR);
	const canStand = (index: number) => (isFree(index) || isStep(index)) && isFree(index + layer) && (isStep(index) || index < (GROUND + 1) * layer || isThing(cells[index - layer]));
	const found = new Set([from]);
	for (const index of found) {
		const { x, y } = spotOf(SIZE, index);
		for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
			if (x + dx < 0 || y + dy < 0 || x + dx >= SIZE || y + dy >= SIZE) continue;
			for (const up of [0, 1, -1]) {
				const next = index + dy * SIZE + dx + up * layer;
				if (next >= GROUND * layer && canStand(next)) found.add(next);
			}
		}
	}
	return found.has(to);
}

test('a room goes on stilts with its door, stands by itself, and comes back down', () => {
	const door: Rider = { id: 2, fit: 'side', recipe: recipeOf(hand, 'door', { x0: 20, y0: 18, z0: GROUND, x1: 20, y1: 18, z1: GROUND }, { turn: 2 }) };
	const world = emptyWorld();
	const low = live(1, roomAt(18, 14), { riders: [door] });
	const high = onStilts(world.grid, low, 5);
	assert.equal(stiltsOf(world.grid, high), 5);
	assert.equal(high.riders[0].recipe.box.z0, GROUND + 5, 'the door goes along');
	const base = settled({ world, live: high });
	for (const [x, y] of [[18, 14], [22, 14], [18, 18], [22, 18]]) for (let z = 0; z < 5; z++) assert.ok(isBlock(base.grid.cells[at(x, y, z)]), `a leg at ${x}, ${y}, level ${z}`);
	assert.ok(!isThing(base.grid.cells[at(20, 16, 2)]), 'the room under it is free');
	assert.deepEqual(findFalling(base.grid, 'first', DEFAULT_DATA), []);
	const down = onStilts(world.grid, high, 0);
	assert.ok(isSame(settled({ world, live: down }), settled({ world, live: low })), 'the same as before');
});

test('windows and torches come in one step, the same on both sides, and not in the door', () => {
	const plain = roomAt(16, 14);
	const wide = fitBox({ ...plain, box: { ...plain.box, x1: 24 }, windows: 'window', hasTorches: true });
	const base = put(emptyWorld(), 1, wide);
	const windows = base.grid.cells.filter((cell, index) => isBlock(cell) && cell !== block(1) && spotOf(SIZE, index).z === GROUND + 1).length;
	assert.ok(windows >= 6, `${windows} windows`);
	assert.ok(amountOf(base, TORCH) >= 4);
	for (let y = 13; y <= 19; y++) for (let x = 15; x <= 25; x++) assert.equal(isThing(base.grid.cells[at(x, y, 2)]), isThing(base.grid.cells[at(40 - x, y, 2)]), 'left and right are the same');
	const again = reopen(base, 1);
	assert.equal(amountOf(settled({ world: again.world, live: { ...again.live!, recipe: { ...wide, hasTorches: undefined }, source: null } }), TORCH), 0, 'one tap takes the torches off');
});

test('a hallway joins two rooms: floor, walls, top, and open at both ends', () => {
	for (const [name, a, b] of [['side by side', roomAt(6, 14), roomAt(24, 14)], ['in the air', roomAt(6, 14, 4), roomAt(24, 14, 4)], ['another height', roomAt(6, 14, 2), roomAt(26, 14, 6)], ['around a corner', roomAt(6, 6, 3), roomAt(26, 26, 3)]] as const) {
		const rooms = put(put(emptyWorld(), 1, a), 2, b);
		const hall = hallBetween(rooms.grid, a, b, hallLike());
		assert.ok(hall, name);
		const base = put(rooms, 3, hall, { host: 2, from: 1, fit: 'way' });
		const middles = [a, b].map(({ box }) => { const { x, y, z } = middleOf(box); return indexOf(SIZE, x, y, z); });
		assert.ok(canWalk(base, middles[0], middles[1]), `${name}: a person can walk through`);
	}
});

test('a hallway finds a new way when a room moves, and the wall closes when it goes away', () => {
	const [a, b] = [roomAt(6, 14), roomAt(24, 14)];
	const rooms = put(put(emptyWorld(), 1, a), 2, b);
	const base = put(rooms, 3, hallBetween(rooms.grid, a, b, hallLike())!, { host: 2, from: 1, fit: 'way' });
	for (const id of [1, 2]) {
		const { world, live: room } = reopen(base, id);
		assert.equal(room!.riders.length, 1, 'the hallway goes along with both rooms');
		const next = settled({ world, live: moved(world.grid, room!, 0, 6, 0) });
		const middles = [1, 2].map((one) => { const { x, y, z } = middleOf(next.built.get(one)!.recipe.box); return indexOf(SIZE, x, y, z); });
		assert.ok(canWalk(next, middles[0], middles[1]));
		assert.equal(next.built.get(3)!.host, 2);
		assert.equal(next.built.get(3)!.from, 1);
	}
	const { world } = reopen(base, 3);
	assert.ok(isSame({ ...world }, rooms), 'both walls are whole again');
	const spun = reopen(base, 1);
	assert.ok(settled({ world: spun.world, live: turned(spun.world.grid, spun.live!) }).built.has(3), 'also after a turn');
});

test('a fighting spot next to a ramp is in reach of the zombies that walk there', () => {
	const ramp = fitBox(lineRecipe(hand, 'ramp', 'ramp', [bend(8, 34), bend(8, 26, 5), bend(8, 14, 5), bend(20, 14, 5)]));
	const room = roomAt(21, 12, 5);
	const world = put(put(emptyWorld(), 1, onStilts(emptyWorld().grid, live(1, roomAt(21, 12)), 5).recipe), 2, ramp);
	assert.equal(room.box.z0, GROUND + 5);
	const stand = standBy(SIZE, hand, ramp)!;
	const base = put(world, 3, stand, { host: 2, fit: 'way' });
	const { x, y, z } = middleOf(stand.box);
	const report = reportSpot(base.grid, 'first', DEFAULT_DATA, indexOf(SIZE, x, y, z), [2], []);
	assert.ok(report, 'the player can stand there');
	assert.ok(report.seen.length > 0, 'the bars do not take the view');
	assert.ok(report.arrives && !report.breaks, 'they have an open way in');
	const bars = [stand.turn, stand.enter];
	assert.ok(bars[0] !== bars[1] && bars[1] !== undefined);
	assert.ok(report.inReach.length > 0, `a club reaches ${report.inReach.length} steps`);
	const { world: rest, live: again } = reopen(base, 2);
	assert.equal(again!.riders.length, 1, 'it goes along with the ramp');
	const wide = resized(rest.grid, again!, fitBox({ ...ramp, width: 3 }));
	const side = wide.riders[0].recipe;
	assert.ok(side.box.x0 !== stand.box.x0 || side.box.y0 !== stand.box.y0 || side.box.x1 !== stand.box.x1, 'it makes room for a wider ramp');
});

test('a fighting spot on a room gets a door, on the side with room', () => {
	const room = roomAt(18, 14, 5);
	const base = put(emptyWorld(), 1, { ...room, hasLegs: true });
	const stand = standBeside(base.grid, hand, room)!;
	const next = put(base, 2, stand, { host: 1, fit: 'way' });
	assert.equal(amountOf(next, DOOR), FITTINGS[DOOR].tall);
	const [inside, outside] = [middleOf(room.box), middleOf(stand.box)].map(({ x, y, z }) => indexOf(SIZE, x, y, z));
	assert.ok(canWalk(next, inside, outside));
	const clicked = standAt(base, hand, { index: at(18, 16, 6), next: at(17, 16, 6), side: [-1, 0, 0] });
	assert.equal(clicked?.host, 1);
	assert.equal(clicked?.recipe.box.z0, GROUND + 5, 'on the floor of the room, wherever the click is');
});

test('a ladder brings its own wall up to a room in the air', () => {
	const room = { ...roomAt(18, 14, 5), hasLegs: true };
	const link = { x: 20, y: 19, z: GROUND + 5, turn: 0, isDoor: true };
	const ladder: Rider = { id: 2, fit: 'way', recipe: recipeOf(hand, 'ladder', { x0: 20, y0: 19, z0: GROUND, x1: 20, y1: 19, z1: GROUND + 5 }, { turn: 0, link, hasLegs: true }) };
	const base = settled({ world: emptyWorld(), live: live(1, room, { riders: [ladder] }) });
	assert.equal(amountOf(base, LADDER), 6);
	for (let z = 0; z < 5; z++) assert.ok(isBlock(base.grid.cells[at(20, 18, z)]), `a block behind the ladder at level ${z}`);
	const { world, live: again } = reopen(base, 1);
	assert.equal(amountOf(settled({ world, live: onStilts(world.grid, again!, 8) }), LADDER), 9, 'it grows with the stilts');
});

test('a torch and a bed stay with their room', () => {
	const room = roomAt(18, 14);
	const world = put(emptyWorld(), 1, room);
	const thing = (x: number, y: number, z: number, kind: number): Recipe => ({ kind: 'block', box: { x0: x, y0: y, z0: GROUND + z, x1: x, y1: y, z1: GROUND + z }, cell: fitting(kind), turn: 0, style: '', axis: 2, isHollow: false });
	const [torch, bed] = [thing(23, 16, 2, TORCH), thing(19, 15, 0, FITTINGS.findIndex(({ id }) => id === 'bed'))];
	assert.ok(isDecoration(torch) && !isDecoration(room));
	assert.equal(roomAround(world, torch.box), 1);
	assert.equal(roomAround(world, thing(30, 30, 0, TORCH).box), null);
	const base = put(put(world, 2, torch, { host: 1, fit: 'in' }), 3, bed, { host: 1, fit: 'in' });
	const { world: rest, live: again } = reopen(base, 1);
	const wider = resized(rest.grid, again!, fitBox({ ...room, box: { ...room.box, x1: 26 } }));
	assert.deepEqual(wider.riders.map(({ recipe }) => recipe.box.x0), [27, 19], 'the torch stays on its wall, and the bed in its corner');
});

test('all new parts come back from a save', () => {
	const [a, b] = [{ ...roomAt(6, 14, 3), hasLegs: true, windows: 'slit', hasTorches: true }, roomAt(24, 14, 3)];
	const rooms = put(put(emptyWorld(), 1, a), 2, b);
	const hall = put(rooms, 3, hallBetween(rooms.grid, a, b, hallLike())!, { host: 2, from: 1, fit: 'way' });
	const base = put(hall, 4, standBeside(hall.grid, hand, b)!, { host: 2, fit: 'way' });
	const back = readParts(JSON.parse(JSON.stringify(writeParts(base))), base.grid);
	assert.equal(back.built.size, 4);
	const same = reopen({ grid: base.grid, ...back }, 1);
	assert.ok(isSame(settled({ world: same.world, live: moved(same.world.grid, same.live!, 0, 0, 0) }), base));
	assert.equal(back.built.get(1)!.recipe.windows, 'slit');
	assert.equal(back.built.get(3)!.from, 1);
});

test('a fighting spot opens the wall of its ramp, and the wall closes again without it', () => {
	const ramp = { ...fitBox(lineRecipe(hand, 'ramp', 'ramp', [bend(8, 34), bend(8, 26, 5), bend(8, 14, 5)])), edge: 'walls' as const };
	const alone = put(emptyWorld(), 1, ramp);
	const base = put(alone, 2, standBy(SIZE, hand, ramp)!, { host: 1, fit: 'way' });
	const report = reportSpot(base.grid, 'first', DEFAULT_DATA, (({ x, y, z }) => indexOf(SIZE, x, y, z))(middleOf(base.built.get(2)!.recipe.box)), [2], []);
	assert.ok(report && report.breaks === 0 && report.inReach.length > 0);
	assert.ok(isSame(reopen(base, 2).world, alone));
});
