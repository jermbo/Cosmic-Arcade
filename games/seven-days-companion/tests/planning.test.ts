// Plates, paths, the shortcut, lines of sight and the growth from one horde to the next.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DEFAULT_DATA as data, PLATE, POLE } from '../src/config/blocks.ts';
import { block, isBlock, shapeOf, withMaterials } from '../src/engine/cell.ts';
import { costOfGrowth } from '../src/engine/cost.ts';
import { rectPlaces } from '../src/engine/edit.ts';
import { finished, growthOf } from '../src/engine/growth.ts';
import { copyGrid, GROUND, indexOf, newGrid, spotOf } from '../src/engine/grid.ts';
import type { Grid, Spot } from '../src/engine/grid.ts';
import { gridAfter, planGuide } from '../src/engine/guide.ts';
import { isProblem, planPath, putPath } from '../src/engine/path.ts';
import type { PathPlan, PathStyle } from '../src/engine/path.ts';
import { findRoutes } from '../src/engine/routes.ts';
import { canSee } from '../src/engine/sight.ts';
import { findFalling } from '../src/engine/stability.ts';
import { findSupports, supportUnder } from '../src/engine/supports.ts';
import { wrapPillar } from '../src/engine/wrap.ts';

const SIZE = 31;
const at = (x: number, y: number, z: number) => indexOf(SIZE, x, y, GROUND + z);
const point = (x: number, y: number, z: number): Spot => ({ x, y, z: GROUND + z });
const OPEN: PathStyle = { material: 2, later: 2, width: 1, edge: 'open' };

/** A small platform on one pillar. */
function mushroom(): Grid {
	const grid = newGrid(SIZE);
	for (let z = 0; z < 8; z++) grid.cells[at(15, 15, z)] = block(2);
	for (const { x, y } of rectPlaces({ x0: 14, y0: 14, x1: 16, y1: 16 })) grid.cells[at(x, y, 8)] = block(2);
	return grid;
}

function pathOn(grid: Grid, points: Spot[], style = OPEN): PathPlan {
	const plan = planPath(grid, points, style);
	assert.ok(!isProblem(plan), JSON.stringify(plan));
	return plan as PathPlan;
}

test('plates around a pillar go up to the floor and touch the pillar', () => {
	const { grid, plates } = wrapPillar(mushroom(), at(15, 15, 2), 2);
	assert.equal(plates, 4 * 8);
	assert.equal(shapeOf(grid.cells[at(14, 15, 0)]), PLATE);
	assert.equal(grid.cells[at(14, 15, 0)] & 3, 1, 'the plate on the left stands against its right side');
	assert.deepEqual(findFalling(grid, 'first', data), []);
	assert.equal(wrapPillar(grid, at(15, 15, 2), 2).plates, 0, 'a second time adds nothing');
});

test('a pillar with four plates needs five blocks to break, a bare one needs one', () => {
	const bare = mushroom();
	const floor = at(15, 15, 8);
	const before = supportUnder(findSupports(bare, 'first', data), floor)!;
	assert.deepEqual([before.breaks.length, before.hitPoints], [1, 5000]);
	const { grid } = wrapPillar(bare, at(15, 15, 0), 2);
	const after = supportUnder(findSupports(grid, 'first', data), floor)!;
	assert.deepEqual([after.breaks.length, after.hitPoints], [5, 25000]);
	assert.notEqual(after.breaks[0], at(15, 15, 0), 'zombies must break a plate first');
});

test('a path climbs, turns a corner, and zombies walk it to the end', () => {
	const points = [point(4, 25, 0), point(20, 25, 9), point(20, 10, 14)];
	for (const width of [1, 2, 3]) {
		for (const edge of ['open', 'bars', 'walls'] as const) {
			const plan = pathOn(newGrid(SIZE), points, { ...OPEN, width, edge });
			const grid = putPath(newGrid(SIZE), plan);
			assert.equal(plan.way.length - 1, 31);
			const [main] = findRoutes(grid, 'first', data, at(20, 10, 14), [0, 1, 2, 3])!.routes;
			assert.ok(main.arrives, `${width} wide, ${edge}`);
			assert.deepEqual(main.breaks, [], `${width} wide, ${edge}`);
		}
	}
});

test('a path goes down into the ground, and opens a wall in its way', () => {
	const grid = newGrid(SIZE);
	for (let x = 0; x < SIZE; x++) for (let z = 0; z < 3; z++) grid.cells[at(x, 20, z)] = block(3);
	const open = putPath(grid, pathOn(grid, [point(15, 28, 0), point(15, 12, 0)]));
	assert.equal(findRoutes(open, 'first', data, at(15, 12, 0), [2])!.routes[0].breaks.length, 0);
	const down = putPath(newGrid(SIZE), pathOn(newGrid(SIZE), [point(15, 25, 0), point(15, 12, -5)]));
	const [main] = findRoutes(down, 'first', data, at(15, 12, -5), [2])!.routes;
	assert.ok(main.arrives && !main.breaks.length);
});

test('a path says why it does not work', () => {
	assert.deepEqual(planPath(newGrid(SIZE), [point(5, 5, 0), point(9, 5, 8)], OPEN), { kind: 'too-steep', missing: 5 });
	assert.deepEqual(planPath(newGrid(SIZE), [point(5, 5, 4), point(15, 5, 4), point(15, 10, 5), point(10, 10, 5), point(10, 2, 5)], OPEN), { kind: 'crosses' });
	assert.deepEqual(planPath(newGrid(SIZE), [point(2, 5, 0), point(30, 5, 26), point(30, 30, 31)], OPEN), { kind: 'too-high' });
});

/** A closed room with one opening at the back, so the open way goes around. */
function room(material: number): Grid {
	const grid = newGrid(SIZE);
	for (const { x, y } of rectPlaces({ x0: 10, y0: 10, x1: 20, y1: 20 }, true)) for (let z = 0; z < 3; z++) grid.cells[at(x, y, z)] = block(material);
	for (const z of [0, 1]) grid.cells[at(15, 10, z)] = 0;
	return grid;
}

test('the shortcut is the wall that breaks when the open way gets too long', () => {
	const player = at(15, 15, 0);
	const report = findRoutes(room(2), 'first', data, player, [2])!;
	const { shortcut, routes: [main] } = report;
	assert.deepEqual(main.breaks, []);
	assert.ok(shortcut && shortcut.breaks.length === 2);
	assert.ok(shortcut.breaks.every((index) => isBlock(room(2).cells[index])));
	assert.equal(shortcut.cells.at(-1), player);
	assert.ok(Math.abs(shortcut.spare - (shortcut.cost - main.cost)) < 0.001);

	// When breaking gets cheaper by more than what is spare, zombies change their mind. By less, they do not.
	const cheaper = (by: number) => {
		const changed = structuredClone(data);
		changed.materials[2].breakCost -= by / 2;
		return findRoutes(room(2), 'first', changed, player, [2])!.routes[0].breaks.length;
	};
	assert.equal(cheaper(shortcut.spare - 1), 0);
	assert.equal(cheaper(shortcut.spare + 1), 2);
});

test('plates around a pillar under a ramp leave the ramp open', () => {
	const grid = newGrid(SIZE);
	const plan = planPath(grid, [point(15, 25, 0), point(15, 15, 8), point(15, 12, 8)], OPEN) as PathPlan;
	const built = putPath(grid, plan);
	for (let z = 0; z < 4; z++) built.cells[at(15, 20, z)] = block(2);
	const { grid: wrapped, plates } = wrapPillar(built, at(15, 20, 0), 2);
	assert.ok(plates > 0);
	for (const index of plan.free) assert.equal(isBlock(wrapped.cells[index]), false);
});

test('plates stop under the floor, also at the corner of a platform', () => {
	const grid = newGrid(SIZE);
	for (const { x, y } of rectPlaces({ x0: 10, y0: 10, x1: 14, y1: 14 })) grid.cells[at(x, y, 5)] = block(2);
	for (let z = 0; z < 5; z++) grid.cells[at(10, 10, z)] = block(2);
	const { grid: wrapped } = wrapPillar(grid, at(10, 10, 0), 2);
	assert.equal(shapeOf(wrapped.cells[at(9, 10, 4)]), PLATE);
	assert.equal(wrapped.cells[at(9, 10, 5)], grid.cells[at(9, 10, 5)]);
});

test('a block that saves no steps is not a shortcut', () => {
	// A straight open way, with one block beside the player that nobody has to break.
	const grid = newGrid(SIZE);
	grid.cells[at(14, 15, 0)] = block(0);
	assert.equal(findRoutes(grid, 'first', data, at(15, 15, 0), [2])!.shortcut, null);
});

test('the player sees through bars and over a half block, but not through a wall', () => {
	const grid = newGrid(SIZE);
	const [player, zombie] = [at(10, 10, 0), at(10, 14, 0)];
	assert.ok(canSee(grid, player, zombie));
	const wall = (shape: number, turn = 0) => {
		const next = copyGrid(grid);
		for (const z of [0, 1]) next.cells[at(10, 12, z)] = block(2, shape, turn);
		return next;
	};
	assert.equal(canSee(wall(0), player, zombie), false);
	assert.ok(canSee(wall(POLE), player, zombie));
	assert.equal(canSee(wall(PLATE), player, zombie), false);
	const low = copyGrid(grid);
	low.cells[at(10, 12, 0)] = block(2);
	assert.ok(canSee(low, player, zombie), 'a wall of 1 block is lower than the eyes');
	assert.equal(canSee(grid, at(10, 10, 0), at(10, 14, -4)), false, 'earth is in the way');
});

test('the next horde pays only for what is new, and its guide ends at the new base', () => {
	const old = mushroom();
	const stronger = copyGrid(old);
	for (let z = 0; z < 8; z++) for (const { x, y } of rectPlaces({ x0: 14, y0: 14, x1: 16, y1: 16 })) if (isBlock(old.cells[at(x, y, z)])) stronger.cells[at(x, y, z)] = withMaterials(old.cells[at(x, y, z)], 3, 3);
	const now = wrapPillar(stronger, at(15, 15, 0), 2).grid;
	now.cells[at(14, 14, 8)] = 0;
	const before = finished(old);
	const growth = growthOf(before, now);
	assert.deepEqual([growth.added.length, growth.upgraded.length, growth.removed.length], [32, 8, 1]);
	const cost = costOfGrowth(before, now, growth, data);
	assert.deepEqual(cost.first, [320, 320, 320, 0]);
	assert.deepEqual(cost.upgrades, [0, 0, 0, 80]);

	const { steps } = planGuide(now, data, 40, before);
	assert.equal(steps[0].kind, 'upgrade');
	assert.equal(steps.at(-1)!.kind, 'take-out');
	assert.equal(steps.flatMap((step) => step.cells).length, 41);
	assert.deepEqual(gridAfter(now, steps, steps.length, before), now);
	assert.deepEqual(planGuide(old, data, 40, old).steps, [], 'nothing changed, so there is nothing to do');
	assert.equal(spotOf(SIZE, steps.at(-1)!.cells[0].index).z, GROUND + 8);
});
