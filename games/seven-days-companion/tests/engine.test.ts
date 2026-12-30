import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DEFAULT_DATA, DOOR, FITTINGS, LADDER } from '../src/config/blocks.ts';
import { block, DUG, fitting, isBlock } from '../src/engine/cell.ts';
import { readCode, writeCode } from '../src/engine/code.ts';
import { costOf } from '../src/engine/cost.ts';
import { cutPart, rectPlaces, turnPart } from '../src/engine/edit.ts';
import { GROUND, indexOf, newGrid, resizeGrid } from '../src/engine/grid.ts';
import type { Grid } from '../src/engine/grid.ts';
import { countThings, gridAfter, planGuide } from '../src/engine/guide.ts';
import { makeIdea } from '../src/engine/ideas.ts';
import { addPillars } from '../src/engine/pillars.ts';
import { newDesign, readDesign, readSettings, writeDesign } from '../src/engine/save.ts';
import { checkStability, findFalling, HOLD } from '../src/engine/stability.ts';
import { findSupports } from '../src/engine/supports.ts';

const data = DEFAULT_DATA;

function put(grid: Grid, x: number, y: number, z: number, cell: number) {
	grid.cells[indexOf(grid.size, x, y, GROUND + z)] = cell;
}

/** A picture of the difference between two large grids needs more memory than there is, so this only says yes or no. */
const isSameGrid = (a: Grid | null, b: Grid): boolean => a?.size === b.size && a.cells.every((cell, at) => cell === b.cells[at]);

function arm(material: number, length: number): Grid {
	const grid = newGrid(41);
	for (let z = 0; z < 3; z++) put(grid, 0, 20, z, block(material));
	for (let x = 1; x <= length; x++) put(grid, x, 20, 2, block(material));
	return grid;
}

test('a straight arm holds 8 wood, 12 cobblestone, 12 concrete or 16 steel', () => {
	[8, 12, 12, 16].forEach((reach, material) => {
		assert.equal(findFalling(arm(material, reach), 'first', data).length, 0, `material ${material} at ${reach}`);
		assert.ok(findFalling(arm(material, reach + 1), 'first', data).length > 0, `material ${material} at ${reach + 1}`);
	});
});

test('yellow starts above 75% of the limit', () => {
	assert.equal(checkStability(arm(0, 6), 'first', data).close, 0);
	assert.ok(checkStability(arm(0, 7), 'first', data).close > 0);
});

test('a very long arm does not overflow the stack', () => {
	const grid = newGrid(51);
	for (let y = 0; y < 51; y++) for (let x = 0; x < 51; x++) if (y % 2 === 0 || x === (y % 4 === 1 ? 50 : 0)) put(grid, x, y, 5, block(0));
	put(grid, 0, 0, 4, block(0));
	assert.ok(findFalling(grid, 'first', data).length > 1000);
});

test('a block over a dug hole does not count as standing on the ground', () => {
	const grid = newGrid(21);
	put(grid, 10, 10, 0, block(0));
	assert.equal(checkStability(grid, 'first', data).holds[indexOf(21, 10, 10, GROUND)], HOLD.pillar);
	for (let y = 9; y <= 11; y++) for (let x = 9; x <= 11; x++) put(grid, x, y, -1, DUG);
	assert.equal(findFalling(grid, 'first', data).length, 1);
});

test('the check uses the material of the stage', () => {
	const grid = arm(0, 10);
	grid.cells.forEach((cell, index) => {
		if (isBlock(cell)) grid.cells[index] = block(0, 0, 0, 2);
	});
	assert.ok(findFalling(grid, 'first', data).length > 0);
	assert.equal(findFalling(grid, 'last', data).length, 0);
});

test('"Add pillars for me" makes a wide platform stand', () => {
	const grid = newGrid(31);
	for (const { x, y } of rectPlaces({ x0: 5, y0: 5, x1: 25, y1: 25 })) put(grid, x, y, 14, block(2));
	const fixed = addPillars(grid, 2, 'first', data);
	assert.equal(fixed.left, 0);
	assert.equal(findFalling(fixed.grid, 'first', data).length, 0);
	assert.ok(fixed.pillars < 30, `${fixed.pillars} pillars`);
});

test('the worst support is the one pillar under an arm', () => {
	const grid = newGrid(21);
	for (let z = 0; z < 6; z++) put(grid, 10, 10, z, block(2));
	for (let x = 11; x < 15; x++) put(grid, x, 10, 5, block(2));
	const [worst] = findSupports(grid, 'first', data);
	assert.deepEqual(worst.breaks, [indexOf(21, 10, 10, GROUND)]);
	assert.equal(worst.fell.length, 9);
	assert.equal(worst.hitPoints, 5000);
});

test('costs match a base counted by hand', () => {
	// 9 concrete blocks as a floor, 3 wood blocks that become cobblestone later, and one door.
	const grid = newGrid(21);
	for (const { x, y } of rectPlaces({ x0: 2, y0: 2, x1: 4, y1: 4 })) put(grid, x, y, 0, block(2));
	for (let x = 2; x <= 4; x++) put(grid, x, 2, 1, block(0, 0, 0, 1));
	for (const z of [1, 2]) put(grid, 3, 4, z, fitting(DOOR));
	const cost = costOf(grid.cells, data);
	assert.deepEqual(cost.first, [120, 90, 90, 0]);
	assert.deepEqual(cost.upgrades, [0, 30, 0, 0]);
	assert.equal(cost.blocks, 12);
	assert.equal(cost.fittings[DOOR], 1);
});

test('a saved design opens with the same grid, and wrong text is refused', () => {
	const { grid } = makeIdea({ type: 'combo', plan: 'cross', storeys: 2, roof: 'step', way: 'corner', fall: 14, material: 2 }, data);
	grid.cells[3] = DUG;
	assert.ok(isSameGrid(readCode(writeCode(grid)), grid));
	const design = { ...newDesign('a', '<b>Fort</b>', grid), line: 'b', day: 21, spots: [{ name: '<i>Roof</i>', index: 500 }, { name: 'Door', index: 12 }], spotAt: 1, marks: new Set([1, 2_000_003]) };
	const read = readDesign(writeDesign(design))!;
	assert.ok(isSameGrid(read.grid, grid));
	assert.deepEqual({ ...read, grid: null, parts: null }, { ...design, grid: null, parts: null });
	const code = writeCode(grid);
	for (const bad of ['', '2.41.', '2.99.0-9', code.slice(0, -4), `${code}_0`, code.replace(`2.${grid.size}`, '2.27'), '2.27.zzzz-z', '2.21.0-9', 'x'.repeat(50)]) assert.equal(readCode(bad), null, bad.slice(0, 20));
	assert.equal(readDesign('{"schemaVersion":1}'), null);
	assert.equal(readDesign('nope'), null);
	assert.equal(readSettings('{"schemaVersion":1,"data":{"materials":[{"mass":0}]}}').data.materials[0].mass, 5);
});

test('a part keeps its blocks when it turns four times', () => {
	const grid = newGrid(21);
	put(grid, 3, 3, 0, block(1, 1, 0));
	put(grid, 4, 3, 0, block(1));
	put(grid, 4, 5, 1, fitting(LADDER, 1));
	const part = cutPart(grid, { x0: 3, y0: 3, z0: GROUND, x1: 4, y1: 5, z1: GROUND + 1 }, 'part');
	assert.deepEqual(turnPart(turnPart(turnPart(turnPart(part)))), part);
	const turned = turnPart(part);
	assert.equal(turned.cells[2], block(1, 1, 1), 'the back left block goes to the back right and faces right');
});

test('a base moves to the middle of a larger plot', () => {
	const grid = newGrid(21);
	put(grid, 10, 10, 0, block(1));
	const { grid: larger, lost } = resizeGrid(grid, 31);
	assert.equal(lost, 0);
	assert.equal(larger.cells[indexOf(31, 15, 15, GROUND)], block(1));
	put(grid, 0, 0, 0, block(1));
	assert.equal(resizeGrid(larger, 21).lost, 0);
});

test('the guide digs first, places each block once, and reports floating blocks', () => {
	const grid = newGrid(21);
	for (const { x, y } of rectPlaces({ x0: 5, y0: 5, x1: 9, y1: 9 })) {
		put(grid, x, y, -1, DUG);
		put(grid, x, y, -2, block(2));
		put(grid, x, y, 0, block(0, 0, 0, 2));
	}
	put(grid, 7, 7, -1, block(2));
	put(grid, 15, 15, 5, block(0));
	const { steps, floating } = planGuide(grid, data, 10);
	assert.deepEqual(floating, [indexOf(21, 15, 15, GROUND + 5)]);
	assert.equal(steps[0].kind, 'dig');
	assert.ok(steps.every((step) => step.cells.length <= 10));
	const built = steps.filter((step) => step.kind !== 'dig' && step.kind !== 'upgrade').flatMap((step) => step.cells.map((cell) => cell.index));
	assert.equal(new Set(built).size, built.length);
	assert.equal(built.length, countThings(grid) - 1);
	const done = gridAfter(grid, steps, steps.length);
	assert.equal(done.cells[indexOf(21, 5, 5, GROUND)], block(2));
	assert.equal(steps.filter((step) => step.kind === 'upgrade').flatMap((step) => step.cells).length, 25);
});

test('every fitting has its own id', () => {
	assert.equal(new Set(FITTINGS.map((known) => known.id)).size, FITTINGS.length);
});
