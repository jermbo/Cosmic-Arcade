// The bot that plays the warm-up rounds of Kersplat.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ColorsGame } from '../src/js/rules/colors/colors-game.js';
import { chooseMove, autoPlay, WARMUP_ROUNDS } from '../src/js/rules/colors/bot.js';
import { fillWell } from './test-boards.js';

test('the warm-up plays every round, and leaves a still board and a full tray', () => {
	const game = new ColorsGame({ seed: 21 });
	assert.equal(autoPlay(game, WARMUP_ROUNDS), WARMUP_ROUNDS);
	assert.equal(game.stats.turns, WARMUP_ROUNDS);
	assert.ok(game.pieces.every(Boolean));
	assert.deepEqual(game.findGroups(), []);
	assert.deepEqual(game.settle(), [], 'no block has a gap above it');
});

test('the bot stops when no piece fits', () => {
	const game = fillWell(new ColorsGame({ lab: { grid: 'small' }, seed: 23 }), Array(8).fill('012012'));
	assert.equal(chooseMove(game), null);
	assert.equal(autoPlay(game, WARMUP_ROUNDS), 0);
});

test('in a whole game the bot always picks a piece that is there and fits', () => {
	const game = new ColorsGame({ seed: 24 });
	let turns = 0;
	for (let move = chooseMove(game); move && turns < 400; move = chooseMove(game)) {
		assert.ok(game.place(move.slot, move.x), `turn ${turns}`);
		game.resolveAll();
		game.refillTray();
		turns++;
	}
	assert.ok(turns > WARMUP_ROUNDS);
});

test('in Timed, the warm-up uses each power-up at once', () => {
	const game = new ColorsGame({ mode: 'timed', seed: 25 });
	game.bag = ['blast'];
	autoPlay(game, WARMUP_ROUNDS);
	assert.deepEqual(game.bag, []);
});
