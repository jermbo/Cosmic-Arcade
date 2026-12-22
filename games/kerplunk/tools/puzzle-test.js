// Plays the saved solution of every Kerblam puzzle. Run: node tools/puzzle-test.js
import assert from 'node:assert/strict';
import { PUZZLES } from '../src/js/rules/lines/puzzle-list.js';
import { PuzzleGame } from '../src/js/rules/lines/puzzle-game.js';

assert.equal(PUZZLES.length, 30);
assert.equal(new Set(PUZZLES.map(({ board, pieces }) => board.join() + pieces.join())).size, PUZZLES.length, 'no puzzle comes twice');

PUZZLES.forEach((puzzle, number) => {
	const game = new PuzzleGame({ puzzle, number });
	const name = `puzzle ${number + 1}`;
	assert.equal(game.resolveStep(), null, `${name} starts with no full line`);
	assert.equal(game.stars, 0);
	for (const [piece, x, y] of puzzle.solution) {
		assert.equal(game.isSolved, false, `${name} needs every piece`);
		assert.ok(game.placeAt(piece % 3, x, y), `${name}: piece ${piece} fits`);
		const step = game.resolveStep();
		assert.equal(game.finishTurn(step ? step.lines : 0), null, 'no power-ups');
		game.refillTray();
	}
	assert.equal(game.isSolved, true, `${name} is solved`);
	assert.equal(game.score, puzzle.threeStars, name);
	assert.equal(game.stars, 3);
	assert.equal(game.stuck, true);
	assert.equal(game.glints, 0, 'a retry is free, so lines pay no Plunks');
	assert.ok(puzzle.twoStars <= puzzle.threeStars);
});
console.log('Puzzles: ok');
