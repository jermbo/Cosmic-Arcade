// Plunks and best scores.
import test from 'node:test';
import assert from 'node:assert/strict';
import { THEMES, STYLES } from '../src/js/shop/shop-items.js';
import { WARMUP_COST, START_POWER_COST, BAN_COST } from '../src/js/shop/prices.js';
import { canAfford, bestScore, recordBest, boostsCost, buyLook } from '../src/js/shop/wallet.js';

const save = () => ({ best: { endless: 500, timed: 300 } });
const itemOf = (list, id) => list.find((item) => item.id === id);
const TIDE = itemOf(THEMES, 'tide');

test('a price can be paid with exactly enough Plunks', () => {
	assert.equal(canAfford(40, 40), true);
	assert.equal(canAfford(39, 40), false);
});

test('each mode keeps its own best score', () => {
	assert.equal(bestScore(save(), 'endless'), 500);
	assert.equal(bestScore(save(), 'timed'), 300);
	assert.deepEqual(recordBest(save(), 'endless', 600), { isBest: true, best: { endless: 600, timed: 300 } });
});

test('a tie is not a new best', () => {
	assert.deepEqual(recordBest(save(), 'timed', 300), { isBest: false, best: save().best });
});

test('recording a best score does not change the save it was given', () => {
	const given = save();
	recordBest(given, 'endless', 9999);
	assert.deepEqual(given, save());
});

test('boosts cost the sum of the ones picked', () => {
	const none = { warmup: false, power: null, ban: null };
	assert.equal(boostsCost(none), 0);
	assert.equal(boostsCost({ ...none, warmup: true }), WARMUP_COST);
	assert.equal(boostsCost({ warmup: true, power: 'prism', ban: 2 }), WARMUP_COST + START_POWER_COST + BAN_COST);
	assert.equal(boostsCost({ ...none, ban: 0 }), BAN_COST, 'shape number 0 is a pick too');
});

test('buying a look takes its price and owns it', () => {
	assert.deepEqual(buyLook(342, ['oat'], TIDE), { glints: 342 - TIDE.price, owned: ['oat', 'tide'] });
});

test('a look is not bought with too few Plunks, or twice', () => {
	assert.equal(buyLook(TIDE.price - 1, ['oat'], TIDE), null);
	assert.equal(buyLook(999, ['oat', 'tide'], TIDE), null);
});

test('Oat, Plum and Patterns are free', () => {
	assert.deepEqual([itemOf(THEMES, 'oat'), itemOf(THEMES, 'plum'), itemOf(STYLES, 'patterns')].map((item) => item.price), [0, 0, 0]);
});
