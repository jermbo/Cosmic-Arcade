// Walk mode: a person goes over ramps and stairs, stops at walls, climbs ladders, opens doors and falls from edges.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DOOR, HATCH, LADDER, SHAPES } from '../src/config/blocks.ts';
import { BODY, SPEED } from '../src/config/body.ts';
import { placeBody, stepBody } from '../src/engine/body.ts';
import type { Body, Wish } from '../src/engine/body.ts';
import { doorCells, isAwayFrom, pushedBy } from '../src/engine/doors.ts';
import { hallBetween } from '../src/engine/build/hall.ts';
import { lineRecipe, recipeOf } from '../src/engine/build/hand.ts';
import type { Hand } from '../src/engine/build/hand.ts';
import { fitBox, STYLES } from '../src/engine/build/recipe.ts';
import type { Kind, Recipe } from '../src/engine/build/recipe.ts';
import { NO_CELLS, noParts, settled } from '../src/engine/build/world.ts';
import { block, DUG, fitting } from '../src/engine/cell.ts';
import { GROUND, indexOf, newGrid } from '../src/engine/grid.ts';
import type { Grid } from '../src/engine/grid.ts';

const SIZE = 41;
const FRAME = 1 / 60;
const at = (x: number, y: number, z = 0) => indexOf(SIZE, x, y, GROUND + z);
const shape = (id: string, turn = 0, tilt = 0) => block(1, SHAPES.findIndex((one) => one.id === id), turn, 1, tilt);
const BACK = { x: 0, y: -1 };
const STILL = { x: 0, y: 0 };

function build(cells: [number, number][]): Grid {
	const grid = newGrid(SIZE);
	for (const [index, cell] of cells) grid.cells[index] = cell;
	return grid;
}
const wall = (y: number, high: number, cell = block(1)): [number, number][] => Array.from({ length: 11 * high }, (_, one) => [at(15 + (one % 11), y, Math.floor(one / 11)), cell]);

/** Walks for some seconds, and opens doors on the way. `until` ends it. */
function go(grid: Grid, start: Body, way: Partial<Wish>, seconds: number, until: (body: Body) => boolean = () => false): Body {
	const wish: Wish = { ...STILL, isRunning: false, isJumping: false, ...way };
	const open = new Set<number>();
	let body = start;
	for (let frame = 0; frame < seconds * 60 && !until(body); frame++) {
		for (const index of pushedBy(grid, body, wish)) for (const cell of doorCells(grid, index)) open.add(cell);
		body = stepBody(grid, body, wish, FRAME, open);
	}
	return body;
}
const standAt = (grid: Grid, x: number, y: number, z = 0): Body => {
	const body = placeBody(grid, at(x, y, z));
	assert.ok(body, 'there is room to stand');
	return go(grid, body, {}, 0.5);
};
const near = (a: number, b: number, room = 0.03) => assert.ok(Math.abs(a - b) <= room, `${a} is not ${b}`);

test('it walks and runs over the ground, and stays on the plot', () => {
	const grid = build([]);
	const walked = go(grid, standAt(grid, 20, 30), BACK, 2);
	near(walked.z, GROUND);
	near(walked.y, 30.5 - SPEED.walk * 2, 0.4);
	assert.ok(go(grid, standAt(grid, 20, 30), { ...BACK, isRunning: true }, 2).y < walked.y - 3);
	near(go(grid, standAt(grid, 20, 3), BACK, 5).y, BODY.radius, 0.1);
});

test('a wall stops it, and it slides along', () => {
	const grid = build(wall(20, 3));
	const start = standAt(grid, 20, 23);
	const stopped = go(grid, start, BACK, 3);
	near(stopped.y, 21 + BODY.radius, 0.08);
	const slid = go(grid, stopped, { x: 0.7, y: -0.7 }, 1);
	assert.ok(slid.x > stopped.x + 1.5);
	near(slid.y, stopped.y, 0.08);
});

test('bars, a plate, a window and a slit stop it too', () => {
	for (const id of ['bars', 'railing', 'plate', 'window', 'slit', 'pole']) {
		const grid = build(wall(20, 2, shape(id)));
		for (const x of [20, 20.13, 20.25, 20.4]) {
			const start = { ...standAt(grid, 20, 23), x: x + 0.3 };
			assert.ok(go(grid, start, { ...BACK, isRunning: true }, 2).y > 20, `${id} at ${x}`);
		}
	}
});

test('ramps and stairs of every kind go up and down again, and the feet stay on them', () => {
	const kinds: [string, [number, number, number][]][] = [
		['ramp', [[22, 0, 0], [21, 1, 0]]],
		['stairs', [[22, 0, 0], [21, 1, 0]]],
	];
	for (const [id, steps] of kinds) {
		const grid = build(steps.map(([y, z]) => [at(20, y, z), shape(id)]));
		grid.cells[at(20, 21, 0)] = block(1);
		for (let y = 14; y <= 20; y++) for (const z of [0, 1]) grid.cells[at(20, y, z)] = block(1);
		const up = go(grid, standAt(grid, 20, 25), BACK, 2.2);
		near(up.z, GROUND + 2);
		const down = go(grid, up, { x: 0, y: 1 }, 3, (body) => body.state === 'air');
		assert.equal(down.state, 'ground', id);
		near(down.z, GROUND);
	}
	const gentle = build([[at(20, 22), shape('gentle-low')], [at(20, 21), shape('gentle-high')], [at(20, 20), block(1)], [at(20, 19), block(1)]]);
	near(go(gentle, standAt(gentle, 20, 25), BACK, 1.5).z, GROUND + 1);
});

test('a full block needs a jump, and two are too high', () => {
	for (const high of [1, 2]) {
		const grid = build([20, 19, 18, 17].flatMap((y) => wall(y, high)));
		const start = standAt(grid, 20, 22);
		near(go(grid, start, BACK, 1).z, GROUND);
		assert.equal(go(grid, start, { ...BACK, isJumping: true }, 1.3).y < 20.5, high === 1);
	}
});

test('it falls from an edge, and says how far', () => {
	const grid = build([20, 19, 18].flatMap((y) => wall(y, 7)));
	const falls = go(grid, standAt(grid, 20, 19, 7), { x: 0, y: 1 }, 4, (body) => body.fell > 0);
	near(falls.fell, 7);
	near(falls.z, GROUND);
	const hop = standAt(newGrid(SIZE), 20, 20);
	assert.ok(go(newGrid(SIZE), stepBody(newGrid(SIZE), hop, { ...STILL, isRunning: false, isJumping: true }, FRAME), {}, 2, (body) => body.fell > 0).fell < 1.5, 'a jump is a small fall');
});

test('a low ceiling stops it, and it does not jump through one', () => {
	const low = build([...wall(20, 3)]);
	low.cells[at(20, 20, 0)] = 0;
	assert.ok(go(low, standAt(low, 20, 22), BACK, 2).y > 21, 'one block is too low');
	low.cells[at(20, 20, 1)] = 0;
	assert.ok(go(low, standAt(low, 20, 22), BACK, 2).y < 19, 'two blocks are enough');
	const roof = build([[at(20, 20, 2), block(1)]]);
	const jumping = go(roof, standAt(roof, 20, 20), { isJumping: true }, 0.2);
	assert.ok(jumping.z + BODY.height <= GROUND + 2.001);
});

test('a ladder goes up to the roof, through a hatch, and back down', () => {
	for (const hasHatch of [false, true]) {
		const grid = build([...[20, 19, 18].flatMap((y) => wall(y, 5)), ...[0, 1, 2, 3, 4].map((z): [number, number] => [at(20, 21, z), fitting(LADDER)])]);
		if (hasHatch) grid.cells[at(20, 21, 5)] = fitting(HATCH);
		if (hasHatch) for (let y = 18; y <= 20; y++) for (let x = 15; x <= 25; x++) grid.cells[at(x, y, 5)] = block(1);
		const roof = GROUND + (hasHatch ? 6 : 5);
		const start = standAt(grid, 20, 23);
		const up = go(grid, start, BACK, 6, (body) => body.y < 20 && body.state === 'ground');
		near(up.z, roof);
		if (hasHatch) continue;
		const down = go(grid, up, { x: 0, y: 1 }, 6);
		assert.equal(down.fell, 0);
		near(down.z, GROUND);
		assert.ok(down.y > 22, 'and it walks on');
	}
});

test('a ladder that starts two blocks up is in reach with a jump', () => {
	const grid = build([...wall(20, 6), ...[2, 3, 4, 5].map((z): [number, number] => [at(20, 21, z), fitting(LADDER)])]);
	const start = go(grid, standAt(grid, 20, 21), BACK, 0.5);
	near(start.z, GROUND);
	assert.ok(go(grid, start, { ...BACK, isJumping: true }, 0.8).z > GROUND + 0.9);
});

test('a door opens for the player, and closes behind them', () => {
	const grid = build(wall(20, 3));
	for (const z of [0, 1]) grid.cells[at(20, 20, z)] = fitting(DOOR);
	const start = standAt(grid, 20, 23);
	assert.deepEqual(pushedBy(grid, start, { ...BACK, isRunning: false, isJumping: false }), []);
	assert.deepEqual(doorCells(grid, at(20, 20, 1)), [at(20, 20, 0), at(20, 20, 1)]);
	const through = go(grid, start, BACK, 2);
	assert.ok(through.y < 19);
	assert.ok(isAwayFrom(SIZE, through, at(20, 20, 0)) === through.y < 18.8);
});

test('it goes down into a pit and stands on the earth', () => {
	const grid = newGrid(SIZE);
	for (let z = -3; z < 0; z++) for (let y = 18; y <= 20; y++) for (let x = 18; x <= 22; x++) grid.cells[at(x, y, z)] = DUG;
	const down = go(grid, standAt(grid, 20, 23), BACK, 3);
	near(down.z, GROUND - 3);
	near(down.y, 18 + BODY.radius, 0.08);
});

test('there is no room to stand in a wall', () => {
	const grid = build(wall(20, 3));
	assert.equal(placeBody(grid, at(20, 20, 0)), null);
	near(standAt(grid, 20, 20, 3).z, GROUND + 3);
});

const hand: Hand = { held: { kind: 'room' }, cell: block(1), turn: 0, isHollow: false, edge: 'open', hallEdge: 'walls', wallHeight: 3, rampWidth: 1, pitDepth: 3, styleOf: (kind: Kind) => STYLES[kind]?.[0].value ?? '' };
const liveOf = (id: number, recipe: Recipe, more = {}) => ({ id, recipe, riders: [], host: null, fit: 'top' as const, supports: NO_CELLS, source: null, ...more });

test('a painted ramp of the builder can be walked, in all its styles', () => {
	for (const style of STYLES.ramp!.map(({ value }) => value)) {
		const grid = newGrid(SIZE);
		const line = lineRecipe({ ...hand, styleOf: () => style }, 'ramp', style, [{ x: 20, y: 34, z: GROUND }, { x: 20, y: 24, z: GROUND + 4 }, { x: 20, y: 20, z: GROUND + 4 }]);
		const world = settled({ world: { grid, ...noParts(grid) }, live: liveOf(1, fitBox(line)) });
		const top = go(world.grid, standAt(world.grid, 20, 37), BACK, 8, (body) => body.y < 20.6);
		near(top.z, GROUND + 4, 0.1);
	}
});

test('a hallway between two heights can be walked from room to room', () => {
	const roomAt = (x: number, y: number, z: number) => recipeOf(hand, 'room', { x0: x, y0: y, z0: GROUND + z, x1: x + 4, y1: y + 4, z1: GROUND + z + 3 });
	for (const [low, high] of [[2, 5], [5, 2], [0, 4], [3, 3]]) {
		const [a, b] = [roomAt(6, 14, low), roomAt(26, 14, high)];
		const grid = newGrid(SIZE);
		const rooms = settled({ world: settled({ world: { grid, ...noParts(grid) }, live: liveOf(1, a) }), live: liveOf(2, b) });
		const hall = hallBetween(rooms.grid, a, b, recipeOf(hand, 'hall', { x0: 0, y0: 0, z0: 0, x1: 0, y1: 0, z1: 0 }, { points: [{ x: 0, y: 0, z: 0 }], width: 1, edge: 'walls' }))!;
		const base = settled({ world: rooms, live: liveOf(3, hall, { host: 2, from: 1, fit: 'way' }) });
		const start = go(base.grid, placeBody(base.grid, at(8, hall.points![0].y, low + (low ? 1 : 0)))!, {}, 0.5);
		const end = go(base.grid, start, { x: 1, y: 0 }, 9);
		assert.ok(end.x > 27, `from ${low} to ${high}: it comes to ${end.x}, ${end.z - GROUND} high`);
	}
});

test('with bent knees, it goes through one block, and it stands up only where there is room', () => {
	const tunnel = build([20, 19, 18, 17].flatMap((y) => wall(y, 3)));
	for (let y = 17; y <= 20; y++) tunnel.cells[at(20, y, 0)] = 0;
	const start = standAt(tunnel, 20, 22);
	assert.ok(go(tunnel, start, BACK, 2).y > 21, 'too low to walk in');
	const inside = go(tunnel, start, { ...BACK, isLow: true }, 1.8);
	assert.ok(inside.y < 20.5 && inside.y > 17.5, `${inside.y}`);
	assert.equal(go(tunnel, inside, {}, 0.3).height, BODY.lowHeight, 'the tunnel is still there');
	const out = go(tunnel, inside, BACK, 4);
	assert.ok(out.y < 16);
	assert.equal(out.height, BODY.height);
	assert.equal(placeBody(tunnel, at(20, 19, 0))?.height, BODY.lowHeight, 'it can start in there');
});

test('a jump still works right after an edge, but only once', () => {
	const grid = build([20, 19, 18].flatMap((y) => wall(y, 5)));
	const edge = go(grid, standAt(grid, 20, 19, 5), { x: 0, y: 1 }, 3, (body) => body.state === 'air');
	const jumped = stepBody(grid, edge, { x: 0, y: 1, isRunning: false, isJumping: true }, FRAME);
	assert.ok(jumped.speedUp > 5);
	assert.ok(stepBody(grid, jumped, { x: 0, y: 1, isRunning: false, isJumping: true }, FRAME).speedUp < jumped.speedUp, 'no jump in the air');
	const late = go(grid, edge, { x: 0, y: 1 }, 0.25);
	assert.ok(stepBody(grid, late, { x: 0, y: 1, isRunning: false, isJumping: true }, FRAME).speedUp < 0);
});

test('it hops up one block by itself when asked, and not up two', () => {
	const stairs = build([...[20, 19].flatMap((y) => wall(y, 1)), ...[18, 17].flatMap((y) => wall(y, 2)), ...wall(16, 4)]);
	const start = standAt(stairs, 20, 23);
	near(go(stairs, start, BACK, 3).z, GROUND);
	const top = go(stairs, start, { ...BACK, hops: true }, 4);
	near(top.z, GROUND + 2);
	near(top.y, 17 + BODY.radius, 0.1);
	assert.equal(top.state, 'ground', 'it does not jump against the wall');
});
