// Parts and painted lines: what the player builds with in the Build screen.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { RAMP } from '../src/config/blocks.ts';
import { blocksOf } from '../src/engine/build/blocks.ts';
import { pullPart } from '../src/engine/build/change.ts';
import { connected, goalsAt } from '../src/engine/build/connect.ts';
import { clickRecipe, lineRecipe, recipeOf, TOP } from '../src/engine/build/hand.ts';
import type { Hand } from '../src/engine/build/hand.ts';
import { stepsOf } from '../src/engine/build/lane.ts';
import type { Bend } from '../src/engine/build/lane.ts';
import { moved, resized, turned } from '../src/engine/build/live.ts';
import { copied, pickUp, reopen } from '../src/engine/build/pick-up.ts';
import { fitBox, laneOf, STYLES } from '../src/engine/build/recipe.ts';
import type { Fit, Kind, Recipe } from '../src/engine/build/recipe.ts';
import { readParts, writeParts } from '../src/engine/build/save-parts.ts';
import { NextStroke } from '../src/engine/build/stroke.ts';
import { NO_CELLS, noParts, resizedWorld, settled, withoutCells } from '../src/engine/build/world.ts';
import type { Live, World } from '../src/engine/build/world.ts';
import { block, isBlock, isThing, shapeOf } from '../src/engine/cell.ts';
import { GROUND, indexOf, newGrid, spotOf } from '../src/engine/grid.ts';
import type { Grid } from '../src/engine/grid.ts';
import { newDesign, readDesign, writeDesign } from '../src/engine/save.ts';

const SIZE = 41;
const at = (x: number, y: number, z = 0) => indexOf(SIZE, x, y, GROUND + z);
const bend = (x: number, y: number, z = 0): Bend => ({ x, y, z: GROUND + z });
const hand: Hand = { held: { kind: 'room' }, cell: block(0), turn: 0, isHollow: false, edge: 'open', hallEdge: 'walls', wallHeight: 3, rampWidth: 1, pitDepth: 3, styleOf: (kind: Kind) => STYLES[kind]?.[0].value ?? '' };

const emptyWorld = (size = SIZE): World => {
	const grid = newGrid(size);
	return { grid, ...noParts(grid) };
};
const live = (id: number, recipe: Recipe, more: Partial<Live> = {}): Live => ({ id, recipe, riders: [], host: null, fit: 'top' as Fit, supports: NO_CELLS, source: null, ...more });
const put = (world: World, id: number, recipe: Recipe, more: Partial<Live> = {}): World => settled({ world, live: live(id, recipe, more) });
const isSameGrid = (a: Grid, b: Grid) => a.size === b.size && a.cells.every((cell, index) => cell === b.cells[index]);
const countIn = ({ cells }: Grid) => cells.reduce((sum, cell) => sum + Number(isThing(cell)), 0);

const room = (z = 0) => recipeOf(hand, 'room', { x0: 18, y0: 14, z0: GROUND + z, x1: 22, y1: 18, z1: GROUND + z + 3 });
const ramp = (...points: Bend[]) => fitBox(lineRecipe(hand, 'ramp', 'ramp', points));

/** 5 up, a flat piece, back at another height: the ramp that the owner asked for. */
const zigzag = () => ramp(bend(5, 30), bend(5, 25, 5), bend(5, 21, 5), bend(10, 21, 10));

test('a ramp climbs, goes flat, turns and climbs again, one block at a time', () => {
	const steps = stepsOf(laneOf(zigzag()));
	assert.equal(Math.max(...steps.map(({ z, by }) => z + by)), GROUND + 10);
	assert.ok(steps.some(({ by }) => by === 0), 'it has a flat piece');
	steps.slice(1).forEach((step, position) => {
		const last = steps[position];
		assert.equal(Math.abs(step.x - last.x) + Math.abs(step.y - last.y), 1, 'the next cell is next to the last one');
		assert.equal(step.z, last.z + last.by, 'and it starts where the last one ended');
	});
	const world = put(emptyWorld(), 1, zigzag());
	const slopes = world.grid.cells.reduce((sum, cell) => sum + Number(isBlock(cell) && shapeOf(cell) === RAMP), 0);
	assert.equal(slopes, 10, 'one ramp block for each level');
});

test('a new piece goes on from the end, and the first piece stays', () => {
	const start = ramp(bend(5, 30), bend(5, 25, 5));
	const stroke = new NextStroke(SIZE, laneOf(start));
	stroke.moveTo({ x: 5, y: 20 }, 0);
	const bends = stroke.bends();
	assert.deepEqual(bends.slice(0, 2), start.points);
	assert.equal(bends.at(-1)!.z, GROUND + 5, 'a flat piece stays on its level');
});

test('a ramp finds its way to the top of a room', () => {
	const world = put(emptyWorld(), 1, room());
	const goals = goalsAt(world.grid, at(20, 18, 3), [0, 1, 0]);
	assert.ok(goals.length);
	const made = connected(world.grid, ramp(bend(0, 0)), goals);
	assert.ok(made?.link);
	const last = stepsOf(laneOf(made)).at(-1)!;
	assert.equal(last.z + last.by, GROUND + 4, 'the end is as high as the roof');
	const before = countIn(world.grid);
	const after = put(world, 2, fitBox(made), { fit: 'way', host: 1 });
	assert.ok(countIn(after.grid) > before);
	for (const [index, cell] of world.grid.cells.entries()) if (isThing(cell)) assert.ok(isThing(after.grid.cells[index]), 'the room stays whole');
});

test('a part comes back as the same part, and moves with what belongs to it', () => {
	const door = clickRecipe(put(emptyWorld(), 1, room()).grid, { ...hand, held: { kind: 'door' } }, { index: at(20, 18, 1), next: at(20, 19, 1), side: [0, 1, 0] }, false)!;
	const world = put(put(emptyWorld(), 1, room()), 2, door, { host: 1, fit: 'side' });
	const state = reopen(world, 1);
	assert.equal(state.live?.riders.length, 1, 'the door comes along');
	assert.ok(isSameGrid(settled(state).grid, world.grid), 'nothing changes when it is only taken');
	const next = settled({ world: state.world, live: moved(state.world.grid, state.live!, 6, 0, 0) });
	assert.equal(countIn(next.grid), countIn(world.grid));
	assert.equal(next.grid.cells[at(26, 18)], world.grid.cells[at(20, 18)], 'the door is still in the wall');
	let around = state.live!;
	for (let turn = 0; turn < 4; turn++) around = turned(state.world.grid, around);
	assert.ok(isSameGrid(settled({ world: state.world, live: around }).grid, world.grid), 'four turns are no turn');
	const larger = resized(state.world.grid, state.live!, pullPart(SIZE, state.live!.recipe, 'x1', 2));
	assert.equal(larger.recipe.box.x1, 24);
});

test('a group remembers its parts, and a copy has parts of its own', () => {
	const world = put(put(emptyWorld(), 1, room()), 2, zigzag(), { fit: 'way' });
	const all = [...world.grid.cells.keys()].filter((index) => isThing(world.grid.cells[index]));
	const group = pickUp(world, all, 3);
	assert.equal(group.live?.recipe.kind, 'group');
	const back = settled(group);
	assert.ok(isSameGrid(back.grid, world.grid));
	assert.deepEqual([...back.built.values()].map(({ recipe }) => recipe.kind).sort(), ['ramp', 'room']);
	let id = 10;
	const copy = copied(group.live!, () => ++id);
	const both = settled({ world: back, live: moved(back.grid, copy, 12, 0, 0) });
	assert.equal(countIn(both.grid), countIn(world.grid) * 2);
	assert.equal(both.built.size, 4);
});

test('a part that loses a block falls apart, and the others stay parts', () => {
	const world = put(put(emptyWorld(), 1, room()), 2, zigzag(), { fit: 'way' });
	const broken = withoutCells(world, new Set([at(18, 14, 1)]));
	assert.deepEqual([...broken.built.values()].map(({ recipe }) => recipe.kind), ['ramp']);
	assert.equal(countIn(broken.grid), countIn(world.grid) - 1);
});

test('a pit digs earth, and a mirrored part is on both sides', () => {
	const pit = clickRecipe(emptyWorld().grid, { ...hand, held: { kind: 'pit' } }, { index: at(10, 10, -1), next: at(10, 10), side: TOP }, true)!;
	const dug = put(emptyWorld(), 1, pit);
	assert.equal(dug.grid.cells.reduce((sum, cell) => sum + Number(cell !== 0), 0), 27);
	const pillar = recipeOf({ ...hand, mirror: { x: true, y: false } }, 'pillar', { x0: 3, y0: 9, z0: GROUND, x1: 3, y1: 9, z1: GROUND + 2 });
	const cells = [...blocksOf(SIZE, pillar).keys()].map((index) => spotOf(SIZE, index).x);
	assert.deepEqual([...new Set(cells)].sort((a, b) => a - b), [3, SIZE - 1 - 3]);
});

test('the parts are saved with the base, and wrong ones only lose their name', () => {
	const world = put(put(emptyWorld(), 1, room()), 2, zigzag(), { fit: 'way' });
	const design = { ...newDesign('a', 'Fort', world.grid), parts: { owner: world.owner, built: world.built } };
	const read = readDesign(writeDesign(design))!;
	assert.ok(isSameGrid(read.grid, world.grid));
	const plain = (value: unknown) => JSON.parse(JSON.stringify(value));
	assert.deepEqual(plain(writeParts(read.parts)), plain(writeParts(world)));
	assert.ok(isSameGrid(settled(reopen({ grid: read.grid, ...read.parts }, 2)).grid, world.grid), 'a saved ramp can still be changed');
	const { owner, list } = writeParts(world);
	const partly = readParts({ owner, list: [list[0], { ...list[1], recipe: { kind: 'castle' } }] }, world.grid);
	assert.equal(partly.built.size, 1);
	assert.equal(partly.owner.some((id) => id === 2), false);
	assert.equal(readParts({ owner: '0-5', list }, world.grid).built.size, 0);
});

test('a base from before version 0.4.0 comes to the middle of a larger plot', () => {
	const old = 21;
	const before = GROUND * old * old + 10 * old + 10;
	const code = `1.21.0-${before.toString(36)}_${block(1).toString(36)}_0-${(old * old * 40 - before - 1).toString(36)}`;
	const read = readDesign(JSON.stringify({ schemaVersion: 1, id: 'a', name: 'Old', code, spots: [{ name: 'Roof', index: before }], marks: [before] }))!;
	const now = indexOf(27, 13, 13, GROUND);
	assert.equal(read.grid.size, 27);
	assert.equal(read.grid.cells[now], block(1));
	assert.equal(read.spots[0].index, now);
	assert.deepEqual([...read.marks], [now]);
});

test('another plot size keeps the parts', () => {
	const world = put(emptyWorld(), 1, room());
	const larger = resizedWorld(world, 53);
	assert.equal(larger.built.get(1)?.recipe.box.x0, 24);
	assert.equal(countIn(larger.grid), countIn(world.grid));
	assert.ok(isSameGrid(settled(reopen(larger, 1)).grid, larger.grid));
});
