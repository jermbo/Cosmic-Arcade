// The Kerblam puzzles: every one can be solved, and the stars count.
import test from 'node:test';
import assert from 'node:assert/strict';
import { PUZZLES } from '../src/js/rules/lines/puzzle-list.js';
import { PuzzleGame } from '../src/js/rules/lines/puzzle-game.js';
import { recordStars, isPuzzleOpen, nextPuzzle } from '../src/js/shop/puzzle-stars.js';

test('there are 30 different puzzles', () => {
	assert.equal(PUZZLES.length, 30);
	assert.equal(new Set(PUZZLES.map(({ board, pieces }) => board.join() + pieces.join())).size, 30);
});

/** Plays the saved solution. It needs every piece, and nothing in a puzzle pays before the end. */
function playSolution(game) {
	for (const [piece, x, y] of game.puzzle.solution) {
		assert.equal(game.isSolved, false, 'it needs every piece');
		assert.ok(game.placeAt(piece % 3, x, y), `piece ${piece} fits`);
		const step = game.resolveStep();
		assert.equal(game.finishTurn(step?.lines ?? 0), null, 'no power-ups');
		game.refillTray();
	}
}

for (const [number, puzzle] of PUZZLES.entries()) {
	test(`puzzle ${number + 1}: the saved solution clears the board for 3 stars`, () => {
		const game = new PuzzleGame({ puzzle, number });
		assert.equal(game.resolveStep(), null, 'it starts with no full line');
		assert.equal(game.stars, 0);
		playSolution(game);
		assert.equal(game.isSolved, true);
		assert.equal(game.stuck, true);
		assert.equal(game.score, puzzle.threeStars);
		assert.equal(game.stars, 3);
		assert.equal(game.glints, 0, 'a retry is free, so lines pay no Plunks');
	});
}

test('a solved puzzle gives 1 to 3 stars by the score', () => {
	const game = new PuzzleGame({ puzzle: { ...PUZZLES[0], twoStars: 500, threeStars: 800 }, number: 0 });
	const starsFor = (score) => {
		game.score = score;
		return game.stars;
	};
	assert.equal(starsFor(900), 0, 'not solved yet');
	game.grid.fill(null);
	assert.deepEqual([499, 500, 799, 800].map(starsFor), [1, 2, 2, 3]);
});

test('only a better result adds stars', () => {
	assert.deepEqual(recordStars({ 0: 1 }, 0, 3), { newStars: 2, stars: { 0: 3 } });
	assert.deepEqual(recordStars({ 0: 3 }, 0, 1), { newStars: 0, stars: { 0: 3 } });
});

test('3 unsolved puzzles are always open', () => {
	assert.deepEqual([0, 1, 2, 3].map((number) => isPuzzleOpen({}, number)), [true, true, true, false]);
	assert.equal(isPuzzleOpen({ 1: 2 }, 3), true);
});

test('the next puzzle is the next unsolved one, or none when all are solved', () => {
	assert.equal(nextPuzzle({ 0: 1, 1: 1 }, 0, 30), 2);
	assert.equal(nextPuzzle({ 0: 1, 1: 1 }, 1, 2), null);
});
