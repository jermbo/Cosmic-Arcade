// The shapes of Kersplat: the list, the checks of the shape lab, and how a shape is picked.
import test, { afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { SHAPES, parseArt, cleanShapes, pickShape, setShapes, MAX_SHAPE_WIDTH } from '../src/js/rules/shapes/shape-list.js';
import { SHAPE_ART } from '../src/js/rules/shapes/shape-art.js';
import { GRID_SIZES } from '../src/js/rules/game-settings.js';

const smallestWell = (side) => Math.min(...Object.values(GRID_SIZES).map((size) => size[side]));
const pickMany = (banned) => new Set(Array.from({ length: 1000 }, (_, i) => pickShape(i / 1000, banned)));
const weightOf = (weight) => cleanShapes([{ weight, art: ['##'] }])[0].weight;

afterEach(() => setShapes(SHAPE_ART));

test('rows of text become cells', () => {
	assert.deepEqual(parseArt(['#', '.', '#']), [[0, 0], [0, 2]]);
	assert.deepEqual(parseArt(['##', '#.']), [[0, 0], [1, 0], [0, 1]]);
});

test('each shape is different, has 3 or more blocks, and fits the smallest well', () => {
	assert.equal(new Set(SHAPES.map((shape) => JSON.stringify(shape))).size, SHAPES.length);
	for (const shape of SHAPES) {
		assert.ok(shape.length >= 3);
		assert.ok(shape.every(([dx, dy]) => dx < smallestWell('cols') && dy < smallestWell('rows')));
	}
});

test('good shapes pass the check, and bad ones are left out', () => {
	const good = { weight: 3, art: ['##', '#.'] };
	const tooWide = '#'.repeat(MAX_SHAPE_WIDTH + 1);
	assert.deepEqual(cleanShapes([good]), [good]);
	assert.deepEqual(cleanShapes([null, 5, 'x', {}, { art: [5] }, { art: ['#'] }, { art: [tooWide] }]), []);
	assert.deepEqual(cleanShapes(null), []);
});

test('a weight stays between 1 and 9, and is 1 when it is missing', () => {
	assert.deepEqual([99, 0, undefined].map(weightOf), [9, 1, 1]);
});

test('a list with no good shape changes nothing', () => {
	assert.equal(setShapes([{ weight: 1, art: ['#'] }]), false);
	assert.equal(SHAPES.length, SHAPE_ART.length);
});

test('every shape can come, except a banned one', () => {
	assert.equal(pickMany().size, SHAPES.length);
	assert.equal(pickMany(0).size, SHAPES.length - 1);
	assert.equal(pickMany(0).has(0), false);
});

test('a ban does nothing when only one shape is left', () => {
	setShapes([{ weight: 1, art: ['##'] }]);
	assert.equal(pickShape(0.5, 0), 0);
});
