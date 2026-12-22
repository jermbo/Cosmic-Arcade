// Each mode gets the right game, and Timed adds the right seconds.
import test from 'node:test';
import assert from 'node:assert/strict';
import { MODES, createModeGame, noBests } from '../src/js/rules/modes.js';
import { ColorsGame } from '../src/js/rules/colors/colors-game.js';
import { LinesGame } from '../src/js/rules/lines/lines-game.js';
import { PuzzleGame } from '../src/js/rules/lines/puzzle-game.js';
import { RiseGame } from '../src/js/rules/rise/rise-game.js';
import { timeForTurn, timeForLines, TIME_FOR_CHAIN, TIME_FOR_BIG_GROUP, BIG_GROUP, LINES_TIME, RISE_TIME } from '../src/js/rules/timed-mode.js';

const GAME_CLASSES = {
	endless: ColorsGame,
	timed: ColorsGame,
	lines: LinesGame,
	linesTimed: LinesGame,
	puzzle: PuzzleGame,
	rise: RiseGame,
	riseTimed: RiseGame,
};

test('each mode makes a game of its own rules, with pieces in the tray', () => {
	assert.deepEqual(Object.keys(MODES), Object.keys(GAME_CLASSES));
	for (const [mode, GameClass] of Object.entries(GAME_CLASSES)) {
		const game = createModeGame(mode, { seed: 1 });
		assert.ok(game instanceof GameClass, mode);
		assert.equal(game.rules, MODES[mode].rules);
		assert.ok(game.pieces.some(Boolean), mode);
	}
});

test('a game gets the options of its mode', () => {
	assert.equal(createModeGame('puzzle', { puzzleNumber: 4 }).number, 4);
	assert.equal(createModeGame('rise', { seed: 1, startLevel: 5 }).level, 5);
	assert.equal(createModeGame('timed', { seed: 1 }).autoPowers, true);
	assert.equal(createModeGame('endless', { seed: 1, bagSize: 4 }).bagSize, 4);
});

test('every mode has a best score, but the puzzles do not', () => {
	assert.deepEqual(noBests(), { endless: 0, timed: 0, lines: 0, linesTimed: 0, rise: 0, riseTimed: 0 });
});

test('a long chain adds time, and a big group adds a bonus', () => {
	const longest = Math.max(...Object.keys(TIME_FOR_CHAIN).map(Number));
	assert.equal(timeForTurn(2), 0);
	assert.equal(timeForTurn(longest), TIME_FOR_CHAIN[longest]);
	assert.equal(timeForTurn(longest + 3), TIME_FOR_CHAIN[longest], 'a longer chain adds the most in the list');
	assert.equal(timeForTurn(3, BIG_GROUP), timeForTurn(3) + TIME_FOR_BIG_GROUP);
	assert.equal(timeForTurn(3, BIG_GROUP - 1), timeForTurn(3));
});

test('more lines at once add more time', () => {
	assert.deepEqual([0, 1, 2, 3, 4, 6].map((lines) => timeForLines(lines, LINES_TIME)), [0, 3, 7, 12, 18, 18]);
	assert.deepEqual([0, 1, 2, 3, 4].map((lines) => timeForLines(lines, RISE_TIME)), [0, 5, 12, 20, 30]);
});
