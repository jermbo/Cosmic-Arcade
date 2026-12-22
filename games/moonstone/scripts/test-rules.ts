// Checks the rules, then lets a bot play many games. Run: npm test -w moonstone
import assert from 'node:assert/strict';
import type { Game, Mode } from '../src/core/game.ts';
import { newGame, playSwap } from '../src/core/game.ts';
import { cellAt } from '../src/core/grid.ts';
import { findMatches, findMoves, hasMatch, hasMove } from '../src/core/matches.ts';
import { Rng } from '../src/core/rng.ts';
import type { Board, Stone, Special, Step } from '../src/core/types.ts';

const LETTERS: Record<string, Stone> = { a: 'garnet', b: 'sapphire', c: 'amber', d: 'jade', e: 'amethyst', f: 'copper', g: 'rose' };

/** A quiet board: no matches anywhere. Tests write their own rows over it. */
const QUIET = ['abcdefga', 'cdefgabc', 'efgabcde', 'gabcdefg', 'bcdefgab', 'defgabcd', 'fgabcdef', 'abcdefga'];

function boardFrom(rows: string[], specials: Record<number, Special> = {}): Board {
	return rows.flatMap((row, rowIndex) =>
		[...row].map((letter, column) => {
			const cell = cellAt(rowIndex, column);
			const special = specials[cell] ?? null;
			return { id: 1000 + cell, stone: special === 'moonstone' ? null : LETTERS[letter], special };
		}),
	);
}

const withRows = (rows: Record<number, string>) => QUIET.map((row, index) => rows[index] ?? row);
const gameWith = (board: Board, mode: Mode = 'zen'): Game => ({ ...newGame(mode, 7), board, nextId: 5000 });

function firstClear(board: Board, from: number, to: number) {
	const result = playSwap(gameWith(board), from, to);
	assert.ok(result, 'the swap should work');
	const step = result.steps[0];
	assert.equal(step.type, 'clear');
	return step as Extract<Step, { type: 'clear' }>;
}

const tests: Record<string, () => void> = {
	'the quiet board has no match'() {
		assert.equal(hasMatch(boardFrom(QUIET)), false);
	},
	'three in a row clears three'() {
		const board = boardFrom(withRows({ 6: 'fgabcdaf', 7: 'gbcdeaga' }));
		// Row 7: g b c d e a g a, with an "a" above the g at column 6.
		assert.equal(hasMatch(board), false);
		const step = firstClear(board, cellAt(6, 6), cellAt(7, 6));
		assert.deepEqual(step.gone.map((gone) => gone.at).sort(), [cellAt(7, 5), cellAt(7, 6), cellAt(7, 7)]);
		assert.equal(step.made.length, 0);
		assert.equal(step.points, 30);
	},
	'a swap with no match does nothing'() {
		assert.equal(playSwap(gameWith(boardFrom(QUIET)), 0, 1), null);
		assert.equal(playSwap(gameWith(boardFrom(QUIET)), 0, 9), null);
	},
	'four in a row makes a comet under the finger'() {
		const board = boardFrom(withRows({ 6: 'fgabcaef', 7: 'gbdaagac' }));
		const step = firstClear(board, cellAt(6, 5), cellAt(7, 5));
		assert.equal(step.gone.length, 4);
		assert.deepEqual(step.made.map(({ piece, at }) => [piece.stone, piece.special, at]), [['garnet', 'comet-row', cellAt(7, 5)]]);
		assert.equal(step.points, 80);
	},
	'line shapes make the right special'() {
		const at = (cells: [number, number][]): Board => {
			const board = boardFrom(QUIET);
			for (const [row, column] of cells) board[cellAt(row, column)] = { id: 1, stone: 'moon' as Stone, special: null };
			return board;
		};
		const made = (cells: [number, number][]) => findMatches(at(cells)).map((match) => match.makes);
		assert.deepEqual(made([[3, 1], [3, 2], [3, 3]]), [null]);
		assert.deepEqual(made([[3, 1], [3, 2], [3, 3], [3, 4]]), ['comet-row']);
		assert.deepEqual(made([[1, 3], [2, 3], [3, 3], [4, 3]]), ['comet-column']);
		assert.deepEqual(made([[3, 1], [3, 2], [3, 3], [3, 4], [3, 5]]), ['moonstone']);
		assert.deepEqual(made([[3, 1], [3, 2], [3, 3], [4, 3], [5, 3]]), ['supernova']);
		assert.deepEqual(made([[3, 1], [3, 2], [3, 3], [4, 2], [5, 2]]), ['supernova']);
	},
	'two comets clear a row and a column'() {
		const board = boardFrom(QUIET, { [cellAt(3, 3)]: 'comet-row', [cellAt(3, 4)]: 'comet-row' });
		const step = firstClear(board, cellAt(3, 3), cellAt(3, 4));
		assert.equal(step.gone.length, 15);
	},
	'a comet and a supernova clear three rows and three columns'() {
		const board = boardFrom(QUIET, { [cellAt(3, 3)]: 'comet-row', [cellAt(3, 4)]: 'supernova' });
		assert.equal(firstClear(board, cellAt(3, 3), cellAt(3, 4)).gone.length, 64 - 25);
	},
	'two supernovas clear five by five'() {
		const board = boardFrom(QUIET, { [cellAt(3, 3)]: 'supernova', [cellAt(3, 4)]: 'supernova' });
		assert.equal(firstClear(board, cellAt(3, 3), cellAt(3, 4)).gone.length, 25);
	},
	'a moonstone clears every stone of the one it meets'() {
		const board = boardFrom(QUIET, { [cellAt(3, 3)]: 'moonstone' });
		const stone = board[cellAt(3, 4)]!.stone;
		const count = board.filter((piece) => piece?.stone === stone).length;
		assert.equal(firstClear(board, cellAt(3, 3), cellAt(3, 4)).gone.length, count + 1);
	},
	'two moonstones clear the board'() {
		const board = boardFrom(QUIET, { [cellAt(3, 3)]: 'moonstone', [cellAt(3, 4)]: 'moonstone' });
		assert.equal(firstClear(board, cellAt(3, 3), cellAt(3, 4)).gone.length, 64);
	},
	'a blast sets off a special it reaches'() {
		const board = boardFrom(QUIET, { [cellAt(3, 3)]: 'comet-row', [cellAt(3, 4)]: 'comet-row', [cellAt(3, 0)]: 'comet-column' });
		assert.equal(firstClear(board, cellAt(3, 3), cellAt(3, 4)).gone.length, 22);
	},
	'the same seed plays the same game'() {
		const play = () => playBot('zen', 42, 30).game;
		assert.deepEqual(play(), play());
	},
};

function checkSettled(game: Game) {
	assert.equal(game.board.length, 64);
	assert.ok(game.board.every(Boolean), 'no holes');
	assert.equal(new Set(game.board.map((piece) => piece!.id)).size, 64, 'every id is its own');
	assert.equal(hasMatch(game.board), false, 'nothing left to clear');
	assert.equal(hasMove(game.board), !game.over, 'a game is over exactly when there is no move');
}

/** Plays random moves until the game ends. */
function playBot(mode: Mode, seed: number, mostMoves: number) {
	const random = new Rng(seed + 99);
	let game = newGame(mode, seed);
	checkSettled(game);
	let moves = 0;
	while (!game.over && moves < mostMoves) {
		const [from, to] = random.pick(findMoves(game.board));
		const result = playSwap(game, from, to);
		assert.ok(result);
		game = result.game;
		checkSettled(game);
		moves++;
	}
	return { game, moves };
}

for (const [name, run] of Object.entries(tests)) {
	run();
	console.log(`ok  ${name}`);
}

const middle = (values: number[]) => values.sort((first, second) => first - second)[Math.floor(values.length / 2)];
const classic = Array.from({ length: 60 }, (_, seed) => playBot('classic', seed, 1500));
const zen = Array.from({ length: 20 }, (_, seed) => playBot('zen', seed, 200));
console.log(`ok  60 classic bot games: middle length ${middle(classic.map((run) => run.moves))} moves, middle score ${middle(classic.map((run) => run.game.score))}, ${classic.filter((run) => !run.game.over).length} never ended`);
console.log(`ok  20 zen bot games of 200 moves: middle score ${middle(zen.map((run) => run.game.score))}, ${middle(zen.map((run) => run.game.moonsFilled))} full moons`);
