import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DEFAULT_DATA, DOOR, LADDER } from '../src/config/blocks.ts';
import { block, DUG, fitting } from '../src/engine/cell.ts';
import { rectPlaces } from '../src/engine/edit.ts';
import { GROUND, indexOf, newGrid } from '../src/engine/grid.ts';
import type { Grid } from '../src/engine/grid.ts';
import { runHorde } from '../src/engine/horde.ts';
import { FALLS, IDEA_CHOICES, makeIdea } from '../src/engine/ideas.ts';
import { findRoutes } from '../src/engine/routes.ts';

const data = DEFAULT_DATA;
const SIZE = 31;
const at = (x: number, y: number, z: number) => indexOf(SIZE, x, y, GROUND + z);

/** A platform on four legs, 5 wide, with its top 14 blocks up. */
function platform(top = 14): Grid {
	const grid = newGrid(SIZE);
	for (const { x, y } of rectPlaces({ x0: 13, y0: 5, x1: 17, y1: 9 })) grid.cells[at(x, y, top - 1)] = block(2);
	for (const [x, y] of [[13, 5], [17, 5], [13, 9], [17, 9]]) for (let z = 0; z < top - 1; z++) grid.cells[at(x, y, z)] = block(2);
	return grid;
}

function addRamp(grid: Grid, top = 14, skip: number[] = []) {
	for (let step = 0; step < top; step++) {
		if (skip.includes(step)) continue;
		const y = 10 + step;
		const z = top - 1 - step;
		grid.cells[at(15, y, z)] = block(2, 1);
		for (let below = 0; below < z; below++) grid.cells[at(15, y, below)] = block(2);
	}
}

const spot = at(15, 7, 14);

test('zombies walk up an open ramp and break nothing', () => {
	const grid = platform();
	addRamp(grid);
	const report = findRoutes(grid, 'first', data, spot, [2, 0])!;
	const [main] = report.routes;
	assert.ok(main.arrives);
	assert.equal(main.side, 2, 'the front is the closest side');
	assert.deepEqual(main.breaks, []);
	assert.equal(main.cells.at(-1), spot);
	assert.equal(report.falls[0].drop, 13, 'the top of the ramp is one block lower than the platform');
	assert.ok(report.wayBack?.arrives, 'a zombie that falls can walk back');
});

test('a door on the way costs more, and is on the list of what they break', () => {
	const grid = platform();
	addRamp(grid);
	const open = findRoutes(grid, 'first', data, spot, [2])!.routes[0].cost;
	for (const y of [5, 6, 7, 8, 9]) for (const x of [13, 14, 16, 17]) if (y === 9) for (const z of [14, 15]) grid.cells[at(x, y, z)] = block(3);
	for (const z of [14, 15]) grid.cells[at(15, 9, z)] = fitting(DOOR);
	const report = findRoutes(grid, 'first', data, spot, [2])!;
	assert.deepEqual([...report.routes[0].breaks].sort(), [at(15, 9, 14), at(15, 9, 15)].sort());
	assert.ok(report.routes[0].cost > open + 15);
});

test('zombies choose a long open way before a concrete wall', () => {
	const grid = newGrid(SIZE);
	for (const { x, y } of rectPlaces({ x0: 10, y0: 10, x1: 20, y1: 20 }, true)) for (let z = 0; z < 3; z++) grid.cells[at(x, y, z)] = block(2);
	const inside = at(15, 15, 0);
	const closed = findRoutes(grid, 'first', data, inside, [2])!.routes[0];
	assert.equal(closed.breaks.length, 2);
	for (const z of [0, 1]) grid.cells[at(15, 10, z)] = 0;
	const open = findRoutes(grid, 'first', data, inside, [2])!.routes[0];
	assert.deepEqual(open.breaks, []);
	assert.ok(open.cells.includes(at(15, 10, 0)), 'it goes around to the hole at the back');
});

test('zombies jump a gap of 1 block, not of 2', () => {
	const build = (gap: number) => {
		const grid = platform();
		addRamp(grid, 14);
		// A flat bridge between the ramp and the platform, with the gap in the middle.
		const longer = platform();
		for (let y = 10; y < 15; y++) if (y < 12 || y >= 12 + gap) longer.cells[at(15, y, 13)] = block(2);
		for (let step = 0; step < 14; step++) longer.cells[at(15, 15 + step, 13 - step)] = block(2, 1);
		for (let step = 0; step < 14; step++) for (let z = 0; z < 13 - step; z++) longer.cells[at(15, 15 + step, z)] = block(2);
		return longer;
	};
	assert.ok(findRoutes(build(1), 'first', data, spot, [2])!.routes[0].arrives);
	assert.equal(findRoutes(build(2), 'first', data, spot, [2])!.routes[0].arrives, false);
	assert.ok(findRoutes(build(2), 'first', { ...data, jumpGap: 2 }, spot, [2])!.routes[0].arrives);
});

test('with no way up, zombies hit what holds the player', () => {
	const grid = platform();
	const report = findRoutes(grid, 'first', data, spot, [2])!;
	assert.equal(report.routes[0].arrives, false);
	assert.ok(report.attacks.length > 0);
	const horde = runHorde(grid, 'first', data, spot, [2]);
	assert.equal(horde.end, 'player-falls');
});

test('zombies climb ladders and walk down into a pit', () => {
	const grid = platform(6);
	for (let z = 0; z < 6; z++) grid.cells[at(15, 10, z)] = fitting(LADDER);
	const climb = findRoutes(grid, 'first', data, at(15, 7, 6), [2])!.routes[0];
	assert.ok(climb.arrives);
	assert.deepEqual(climb.breaks, []);

	const pit = newGrid(SIZE);
	for (const { x, y } of rectPlaces({ x0: 12, y0: 12, x1: 18, y1: 18 })) for (const z of [-1, -2, -3]) pit.cells[at(x, y, z)] = DUG;
	const down = findRoutes(pit, 'first', data, at(15, 15, -3), [2])!.routes[0];
	assert.ok(down.arrives);
	assert.equal(down.longestDrop, 3);
});

test('zombies reach the player in each horde idea, and no route crosses solid blocks for free', () => {
	for (const way of Object.keys(IDEA_CHOICES.way) as (keyof typeof IDEA_CHOICES.way)[]) {
		for (const type of ['horde', 'combo'] as const) {
			for (const fall of FALLS) {
				const idea = makeIdea({ type, plan: 'square', storeys: 2, roof: 'flat', way, fall, material: 2 }, data);
				const report = findRoutes(idea.grid, 'first', data, idea.spot, [0, 1, 2, 3])!;
				assert.ok(report.routes[0].arrives, `${type} ${way} ${fall}`);
				assert.deepEqual(report.routes[0].breaks, [], `${type} ${way} ${fall} is open`);
				if (fall >= 10) assert.ok(report.falls[0].drop >= fall, `${type} ${way} ${fall} drops ${report.falls[0]?.drop}`);
			}
		}
	}
});
