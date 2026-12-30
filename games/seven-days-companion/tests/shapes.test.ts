// The form of each shape, its turns, and what a finger hits in 3D.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FITTINGS, HALF, PLATE, POLE, RAMP, SHAPES } from '../src/config/blocks.ts';
import { cellOnLayer, hitOf, turnToward } from '../src/engine/aim.ts';
import type { Ray } from '../src/engine/aim.ts';
import { block, DUG, fitting, isKnownCell, shapeOf, tiltOf, turnOf, withMaterials } from '../src/engine/cell.ts';
import { readCode, writeCode } from '../src/engine/code.ts';
import { turnPart } from '../src/engine/edit.ts';
import { GROUND, indexOf, newGrid } from '../src/engine/grid.ts';
import { formOf, isInForm, isLow, mirrorCell, tiltName, tiltsOf } from '../src/engine/orient.ts';

const ids = SHAPES.map((shape) => shape.id);
const shapeAt = (id: string): number => ids.indexOf(id);
const TILTS = [0, 1, 2, 3, 4, 5];
const TURNS = [0, 1, 2, 3];
const everyWay = SHAPES.flatMap((_, shape) => TILTS.flatMap((tilt) => TURNS.map((turn) => block(1, shape, turn, 2, tilt))));

test('there are 26 shapes, and the 6 old ones keep their place', () => {
	assert.equal(SHAPES.length, 26);
	assert.equal(new Set(ids).size, 26);
	assert.deepEqual(ids.slice(0, 6), ['block', 'ramp', 'stairs', 'pole', 'half', 'plate']);
});

test('a cell keeps its shape, its turn and how it lies, also in a saved base', () => {
	const grid = newGrid(41);
	everyWay.forEach((cell, at) => (grid.cells[GROUND * 41 * 41 + at] = cell));
	const read = readCode(writeCode(grid));
	assert.ok(read?.cells.every((cell, at) => cell === grid.cells[at]));
	const cell = block(1, 25, 3, 2, 5);
	assert.deepEqual([shapeOf(cell), turnOf(cell), tiltOf(cell)], [25, 3, 5]);
	assert.deepEqual([shapeOf(withMaterials(cell, 2, 3)), tiltOf(withMaterials(cell, 2, 3))], [25, 5]);
});

test('a base from version 0.2.0 opens with the same blocks', () => {
	// A row of cells as 0.2.0 wrote them: kind, turn, shape, material, material for later.
	const old = (material: number, shape: number, turn: number, later: number) => (2 << 13) | turn | (shape << 2) | (material << 6) | (later << 9);
	const cells = [old(2, 0, 0, 2), old(0, 1, 3, 2), old(3, 5, 1, 3), (3 << 13) | 2 | (7 << 2)];
	const rest = 21 * 21 * 40 - 21 * 21 * GROUND - cells.length;
	const grid = readCode(`1.21.0-${(21 * 21 * GROUND).toString(36)}_${cells.map((cell) => cell.toString(36)).join('_')}_0-${rest.toString(36)}`);
	assert.ok(grid);
	const read = [...grid.cells.slice(21 * 21 * GROUND, 21 * 21 * GROUND + 4)];
	assert.deepEqual(read, [block(2), block(0, RAMP, 3, 2), block(3, PLATE, 1), fitting(7, 2)]);
	assert.ok(read.every((cell) => tiltOf(cell) === 0));
});

test('a cell that this version does not know is refused', () => {
	const counts = { materials: 4, shapes: SHAPES.length, fittings: FITTINGS.length };
	assert.ok(everyWay.every((cell) => isKnownCell(cell, counts)));
	for (const bad of [block(1, 26), block(1, 0, 0, 1, 6), block(1) | (1 << 12), block(1) | (1 << 22), block(3, 0, 0, 1)]) assert.ok(!isKnownCell(bad, counts), String(bad));
});

test('the old shapes keep their rule for zombies', () => {
	const low = SHAPES.slice(0, 6).map((_, shape) => isLow(block(0, shape)));
	assert.deepEqual(low, [false, true, true, false, true, false]);
});

test('zombies walk on a plate that lies on the floor, not on one that hangs or on an upside-down ramp', () => {
	assert.ok(isLow(block(0, PLATE, 0, 0, 1)));
	assert.ok(!isLow(block(0, PLATE, 0, 0, 3)));
	assert.ok(!isLow(block(0, RAMP, 0, 0, 2)));
	for (const id of ['ramp-corner', 'ramp-inner', 'gentle-low', 'gentle-high', 'pyramid', 'slab', 'stairs-corner', 'stairs-inner']) assert.ok(isLow(block(0, shapeAt(id))), id);
	for (const id of ['round', 'corner-plate', 'bars', 'railing', 'slit', 'window', 'arch']) assert.ok(!isLow(block(0, shapeAt(id))), id);
});

test('every form stays in its cell, and each of its faces is flat', () => {
	for (const cell of everyWay) {
		for (const { sides } of formOf(cell).solids) {
			for (const { points, normal, reach } of sides) {
				for (const point of points) {
					assert.ok(point.every((value) => value > -1e-9 && value < 1 + 1e-9), SHAPES[shapeOf(cell)].id);
					assert.ok(Math.abs(normal[0] * point[0] + normal[1] * point[1] + normal[2] * point[2] - reach) < 1e-9, SHAPES[shapeOf(cell)].id);
				}
			}
		}
	}
});

test('the pieces of a shape are convex: no point is outside of a side', () => {
	for (let shape = 0; shape < SHAPES.length; shape++) {
		for (const { sides } of formOf(block(0, shape)).solids) {
			const points = sides.flatMap((side) => side.points);
			for (const { normal, reach } of sides) for (const point of points) assert.ok(normal[0] * point[0] + normal[1] * point[1] + normal[2] * point[2] < reach + 1e-9, SHAPES[shape].id);
		}
	}
});

test('four turns, or two mirrors, bring a block back', () => {
	for (const cell of everyWay) {
		const { key } = formOf(cell);
		assert.equal(formOf(mirrorCell(mirrorCell(cell, 'x'), 'x')).key, key);
		assert.equal(formOf(mirrorCell(mirrorCell(cell, 'y'), 'y')).key, key);
		let part = { name: '', width: 1, depth: 1, height: 1, cells: [cell] };
		for (let turn = 0; turn < 4; turn++) part = turnPart(part);
		assert.equal(part.cells[0], cell);
	}
});

test('a mirror shows the real mirror image, also of a corner', () => {
	const steps = [0.1, 0.3, 0.45, 0.62, 0.9];
	for (const cell of everyWay) {
		const [byX, byY] = [mirrorCell(cell, 'x'), mirrorCell(cell, 'y')];
		for (const x of steps) {
			for (const y of steps) {
				for (const z of steps) {
					const isThere = isInForm(cell, [x, y, z]);
					assert.equal(isInForm(byX, [1 - x, y, z]), isThere, `${SHAPES[shapeOf(cell)].id} ${tiltOf(cell)}`);
					assert.equal(isInForm(byY, [x, 1 - y, z]), isThere, `${SHAPES[shapeOf(cell)].id} ${tiltOf(cell)}`);
				}
			}
		}
	}
});

test('a shape only offers the ways to lie that look different', () => {
	assert.deepEqual(tiltsOf(0), [0]);
	assert.deepEqual(tiltsOf(PLATE), [0, 1, 3]);
	assert.deepEqual(tiltsOf(HALF).length, 3);
	assert.deepEqual(tiltsOf(POLE).length, 2);
	assert.equal(tiltName(block(0, 0, 0, 0, 2)), '');
	assert.equal(tiltName(block(0, RAMP, 0, 0, 2)), 'upside down');
});

const SIZE = 21;
const at = (x: number, y: number, z: number) => indexOf(SIZE, x, y, GROUND + z);
/** A line straight down, or from the front, to the middle of a cell. */
const fromTop = (x: number, y: number): Ray => ({ from: [x + 0.5, y + 0.5, 60], way: [0, 0, -1] });
const fromFront = (x: number, z: number, height = 0.5): Ray => ({ from: [x + 0.5, 60, GROUND + z + height], way: [0, -1, 0] });

test('a tap on the ground finds the cell above it, and a tap on a wall the cell in front of it', () => {
	const grid = newGrid(SIZE);
	assert.deepEqual(hitOf(grid, fromTop(4, 5)), { index: at(4, 5, -1), next: at(4, 5, 0), side: [0, 0, 1] });
	grid.cells[at(4, 5, 0)] = block(2);
	assert.deepEqual(hitOf(grid, fromTop(4, 5)), { index: at(4, 5, 0), next: at(4, 5, 1), side: [0, 0, 1] });
	assert.deepEqual(hitOf(grid, fromFront(4, 0)), { index: at(4, 5, 0), next: at(4, 6, 0), side: [0, 1, 0] });
	assert.equal(hitOf(grid, { from: [4, 4, 60], way: [0, 0, 1] }), null, 'a line up into the sky');
});

test('a tap goes past a thin shape, and a ramp counts as its top', () => {
	const grid = newGrid(SIZE);
	grid.cells[at(4, 5, 0)] = block(2, POLE);
	grid.cells[at(4, 3, 0)] = block(2);
	assert.equal(hitOf(grid, fromFront(4, 0))?.index, at(4, 5, 0));
	assert.equal(hitOf(grid, { from: [4.1, 60, GROUND + 0.5], way: [0, -1, 0] })?.index, at(4, 3, 0));
	grid.cells[at(8, 5, 0)] = block(2, RAMP);
	assert.deepEqual(hitOf(grid, fromFront(8, 0))?.side, [0, 0, 1]);
});

test('a slanted line hits the block that is in front', () => {
	const grid = newGrid(SIZE);
	for (let z = 0; z < 6; z++) grid.cells[at(10, 10, z)] = block(2);
	grid.cells[at(10, 14, 0)] = block(2);
	const target = [10.5, 11, GROUND + 3.5];
	const from = [18, 19, GROUND + 9] as const;
	const hit = hitOf(grid, { from, way: [target[0] - from[0], target[1] - from[1], target[2] - from[2]] });
	assert.deepEqual([hit?.index, hit?.side], [at(10, 10, 3), [0, 1, 0]]);
});

test('hidden layers, a hole and a full cell', () => {
	const grid = newGrid(SIZE);
	grid.cells[at(4, 4, 6)] = block(2);
	assert.equal(hitOf(grid, fromTop(4, 4), GROUND + 3)?.index, at(4, 4, -1), 'the block above the cut is not there');
	grid.cells[at(7, 7, -1)] = DUG;
	assert.equal(hitOf(grid, fromTop(7, 7))?.next, at(7, 7, -1));
	grid.cells[at(12, 12, 0)] = block(2);
	grid.cells[at(12, 12, 1)] = block(2, shapeAt('corner-pole'));
	assert.equal(hitOf(grid, { from: [12.8, 12.8, 60], way: [0, 0, -1] })?.next, null, 'something is there already');
});

test('a level that is held gets the tap, also in the air', () => {
	assert.equal(cellOnLayer(SIZE, fromTop(3, 9), GROUND + 5), at(3, 9, 5));
	assert.equal(cellOnLayer(SIZE, { from: [3, 9, 60], way: [0, 0, 1] }, GROUND + 5), null);
	assert.equal(cellOnLayer(SIZE, { from: [30, 9, 60], way: [0, 0, -1] }, GROUND), null);
});

test('a plate turns to the block that was tapped', () => {
	// The right side of a block was tapped, so the block is on the left of the plate.
	assert.equal(turnToward([1, 0, 0]), 3);
	assert.equal(turnToward([0, 1, 0]), 0);
	assert.equal(turnToward([0, 0, 1]), null);
	assert.ok(isInForm(block(0, PLATE, 3), [0.05, 0.5, 0.5]));
});
