// Forks: which bases belong together, what a new one is called, and that old saves still open.
import assert from 'node:assert/strict';
import test from 'node:test';
import { newGrid } from '../src/engine/grid.ts';
import { newDesign } from '../src/engine/save.ts';
import type { Design } from '../src/engine/save.ts';
import { familyOf, forkName, parentOf, sameDayOf } from '../src/engine/versions.ts';
import type { Line } from '../src/engine/versions.ts';

function lineOf(id: string, name: string, forkOf: string | null = null, days = [7]): Line {
	return { id, name, days: days.map((day): Design => ({ ...newDesign(`${id}-${day}`, name, newGrid(21)), line: id, day, forkOf: forkOf && `${forkOf}-${day}` })) };
}

const tower = lineOf('a', 'Tower');
const towerB = lineOf('b', 'Tower B', 'a');
const towerC = lineOf('c', 'Tower C', 'b');
const cabin = lineOf('d', 'Cabin');
// The newest base is the first in the list.
const lines = [cabin, towerC, towerB, tower];

test('a fork of a fork is in the same family, the first base on top', () => {
	assert.deepEqual(familyOf(lines, towerC).map((line) => line.id), ['a', 'b', 'c']);
	assert.deepEqual(familyOf(lines, cabin).map((line) => line.id), ['d']);
});

test('a deleted original does not break its forks', () => {
	const left = [cabin, towerC, towerB];
	assert.equal(parentOf(left, towerB), null);
	assert.deepEqual(familyOf(left, towerC).map((line) => line.id), ['b', 'c']);
});

test('bases that point at each other do not hang the app', () => {
	const one = lineOf('x', 'One', 'y');
	const two = lineOf('y', 'Two', 'x');
	assert.ok(familyOf([one, two], one).some((line) => line.id === 'x' || line.id === 'y'));
});

test('a fork gets the next free letter', () => {
	assert.equal(forkName([tower], tower), 'Tower B');
	assert.equal(forkName(lines, tower), 'Tower D');
	assert.equal(forkName(lines, towerB), 'Tower D');
	assert.equal(forkName([lineOf('e', 'Plan B')], lineOf('e', 'Plan B')), 'Plan B B');
	assert.ok(forkName([], lineOf('f', 'x'.repeat(50))).length <= 50);
});

test('two versions compare on the same day, or on the last one', () => {
	const long = lineOf('l', 'Long', null, [7, 14, 21]);
	assert.equal(sameDayOf(long, 14).day, 14);
	assert.equal(sameDayOf(long, 35).day, 21);
});
