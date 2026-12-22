// The rules of Kerblam: full rows and columns, combos, gems, power-ups and the end of a game.
import test from 'node:test';
import assert from 'node:assert/strict';
import { LinesGame, LINES_POWERS, REWARD_COMBO, GEM_GLINTS } from '../src/js/rules/lines/lines-game.js';
import { COMBO_TRIES } from '../src/js/rules/lines/lines-board.js';
import { LINES_SHAPES, LONGEST_LINES_SHAPE } from '../src/js/rules/lines/lines-shapes.js';
import { fillWell, pieceFrom, seedsUpTo } from './test-boards.js';

const FULL = '########';
const GAP_AT_END = '#######.';
const GAP_AT_START = '.#######';

const board = (rows, seed = 1) => fillWell(new LinesGame({ seed }), rows);
const singleBlock = () => pieceFrom(['#']);

/** Places a piece and clears what is full. Returns the step. */
function placeAndClear(game, piece, x, y) {
	game.pieces[0] = piece;
	assert.ok(game.placeAt(0, x, y), 'the piece fits');
	return game.resolveStep();
}

// ---- placing ----

test('a piece goes on any open spot and stays there', () => {
	const game = board([]);
	game.pieces[0] = pieceFrom(['##']);
	assert.equal(game.placeAt(0, 7, 0), null, 'not over the edge');
	assert.equal(game.placeAt(0, 3, 5).length, 2);
	assert.ok(game.get(3, 5) && game.get(4, 5));
	assert.equal(game.score, 20);
	assert.equal(game.resolveStep(), null);
});

test('every shape has 2 or more blocks and is not too long', () => {
	for (const { cells } of LINES_SHAPES.shapes) {
		assert.ok(cells.length >= 2);
		assert.ok(cells.every(([dx, dy]) => dx < LONGEST_LINES_SHAPE && dy < LONGEST_LINES_SHAPE));
	}
});

// ---- clearing ----

test('a full row clears for 100 points, and the other blocks stay where they are', () => {
	const game = board(['#.......', GAP_AT_END]);
	assert.equal(game.cellsClearedBy(singleBlock(), 7, 1).size, 8, 'the preview sees the row');
	const step = placeAndClear(game, singleBlock(), 7, 1);
	assert.deepEqual([step.lines, step.points, step.glints, step.cleared.length], [1, 100, 0, 8]);
	assert.ok(game.get(0, 0));
});

test('a row and a column at once pay 300 points and 1 Plunk, and an empty board 10 Plunks more', () => {
	const game = board([GAP_AT_END, ...Array(7).fill('.......#')]);
	const step = placeAndClear(game, singleBlock(), 7, 0);
	assert.deepEqual([step.lines, step.points, step.cleared.length, step.allClear, step.glints], [2, 300, 15, true, 1 + 10]);
});

// ---- the combo ----

test('the combo multiplies the points of the lines, up to 8 times', () => {
	const pointsWithCombo = (clearsBefore) => {
		const game = board([GAP_AT_END, '#.......']);
		game.combo = clearsBefore;
		return placeAndClear(game, singleBlock(), 7, 0).points;
	};
	assert.deepEqual([0, 2, 7, 8, 30].map(pointsWithCombo), [100, 300, 800, 800, 800]);
});

test('the combo ends after 3 pieces in a row with no clear', () => {
	const game = board([GAP_AT_END, '#.......']);
	placeAndClear(game, singleBlock(), 7, 0);
	game.finishTurn(1);
	for (let miss = 1; miss < COMBO_TRIES; miss++) game.finishTurn(0);
	assert.equal(game.combo, 1);
	game.finishTurn(0);
	assert.equal(game.combo, 0);
});

// ---- gems ----

test('a gem pays Plunks when its block clears', () => {
	const piece = singleBlock();
	piece.cells[0].hasGem = true;
	const step = placeAndClear(board([GAP_AT_END, '#.......']), piece, 7, 0);
	assert.deepEqual([step.gems, step.glints], [1, GEM_GLINTS]);
});

test('about 1 in 6 pieces has a gem, and never more than one', () => {
	const game = board([]);
	const gemCounts = Array.from({ length: 6000 }, () => game.makePiece().cells.filter((cell) => cell.hasGem).length);
	const withGem = gemCounts.filter((count) => count === 1).length;
	assert.ok(gemCounts.every((count) => count <= 1));
	assert.ok(withGem > 850 && withGem < 1150, `${withGem} of 6000`);
});

// ---- the tray ----

const ONE_SMALL_GAP = ['..######', ...Array(7).fill(FULL)]; // only a flat piece of 2 fits

test('on a full board, a new tray always has a piece that fits', () => {
	for (const seed of seedsUpTo(40)) {
		const game = board(ONE_SMALL_GAP, seed);
		game.pieces = [null, null, null];
		game.refillTray();
		assert.ok(game.hasMove(), `seed ${seed}`);
	}
});

test('a reroll always gives a piece that fits', () => {
	for (const seed of seedsUpTo(40)) {
		const game = board(ONE_SMALL_GAP, seed);
		game.reroll();
		assert.ok(game.hasMove(), `seed ${seed}`);
	}
});

// ---- power-ups ----

test('two lines at once, or every third clear of a combo, earn a power-up', () => {
	const earns = (lines, combo) => {
		const game = board([]);
		game.combo = combo;
		return Boolean(game.finishTurn(lines));
	};
	assert.equal(earns(1, 1), false);
	assert.equal(earns(2, 1), true);
	assert.equal(earns(1, REWARD_COMBO), true);
	assert.equal(earns(1, REWARD_COMBO + 1), false);
	assert.equal(earns(1, REWARD_COMBO * 2), true);
	assert.equal(earns(0, REWARD_COMBO), false);
});

test('the stronger power-ups come less often, and never twice in a row', () => {
	const game = board([], 7);
	const counts = { turn: 0, blast: 0, single: 0 };
	let last = null;
	for (let i = 0; i < 6000; i++) {
		game.bag = [];
		const { kind } = game.finishTurn(2);
		assert.notEqual(kind, last);
		last = kind;
		counts[kind]++;
	}
	assert.deepEqual(Object.keys(LINES_POWERS), Object.keys(counts));
	assert.ok(counts.turn > counts.blast && counts.blast > counts.single * 1.5, JSON.stringify(counts));
});

test('a Turn is spent on the first turn, and more turns of that piece are free', () => {
	const game = board([]);
	game.bag = ['turn'];
	game.pieces = [pieceFrom(['##', '##']), pieceFrom(['###']), null];
	assert.equal(game.useTurn(0), false, 'a square is the same after a turn');
	assert.equal(game.turnPiece(1), false, 'not without a Turn');
	assert.equal(game.useTurn(1), true);
	assert.deepEqual([game.pieces[1].w, game.pieces[1].h, game.bag.length], [1, 3, 0]);
	assert.equal(game.turnPiece(1), true);
	assert.equal(game.pieces[1].w, 3);
});

test('a Single makes a piece one block, and keeps its gem', () => {
	const game = board([]);
	game.pieces[0] = pieceFrom(['###']);
	game.pieces[0].cells[2].hasGem = true;
	game.bag = ['single'];
	assert.equal(game.useSingle(0), true);
	assert.equal(game.pieces[0].cells.length, 1);
	assert.equal(game.pieces[0].cells[0].hasGem, true);
});

test('a Blast clears 3 by 3 blocks for 10 points each, and does not count as a line', () => {
	const game = board(['###', '###', '###', '###']);
	game.bag = ['blast'];
	game.useBlast(1, 1);
	const step = game.resolveStep();
	assert.deepEqual([step.cleared.length, step.points, step.lines, game.combo], [9, 90, 0, 0]);
});

// ---- the end of a game ----

test('the game is over only when no power-up in the bag can help', () => {
	const game = board([GAP_AT_START, GAP_AT_START, GAP_AT_START, ...Array(5).fill(FULL)]); // a gap of 1 by 3
	const isStuckWith = (art, ...bag) => {
		game.pieces = [pieceFrom(art), null, null];
		game.bag = bag;
		return game.stuck;
	};
	assert.equal(isStuckWith(['###']), true);
	assert.equal(isStuckWith(['###'], 'turn'), false);
	assert.equal(isStuckWith(['####'], 'turn'), true, 'it is too long, also when it is turned');
	assert.equal(isStuckWith(['####'], 'blast'), false);
	assert.equal(isStuckWith(['####'], 'single'), false);
});

test('Keep going clears 4 by 4 blocks in the middle, once, and always leaves a move', () => {
	for (const seed of seedsUpTo(40)) {
		const game = board(Array(8).fill(FULL), seed);
		assert.equal(game.useSecondWind().length, 16);
		assert.ok(game.hasMove(), `seed ${seed}`);
		assert.equal(game.useSecondWind(), null);
	}
});
