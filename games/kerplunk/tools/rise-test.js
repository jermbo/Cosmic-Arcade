// The rules of Kerfloat: the floating piece, rows, levels, the meter, power-ups and the end of a game.
import test from 'node:test';
import assert from 'node:assert/strict';
import { RiseGame, SLOW_SECONDS, RISE_POWERS } from '../src/js/rules/rise/rise-game.js';
import { levelAfter, stepSecondsAt, LAST_LEVEL, START_SPEEDS } from '../src/js/rules/rise/rise-levels.js';
import { fillWell, pieceFrom, wellRows } from './test-boards.js';

const GAP_AT_END = '########.';
const BOTTOM_ROW = 15;

const board = (rows, options = {}) => fillWell(new RiseGame({ seed: 1, ...options }), rows);

/** A game with this piece floating at the bottom. */
function floating(rows, art = ['###'], options = {}) {
	const game = board(rows, options);
	game.pieces[0] = pieceFrom(art);
	assert.equal(game.spawn(), true);
	return game;
}

/** Locks a piece with its top left corner at (x, y), and clears what is full. Returns the step. */
function lockAndClear(game, art, x, y) {
	game.active = { ...pieceFrom(art), x, y };
	game.lock();
	return game.resolveStep();
}

/** Moves the piece to a wall: -1 is left and 1 is right. */
function steerToWall(game, step) {
	while (game.steer(step));
}

// ---- the floating piece ----

test('a new piece comes in at the bottom and floats up one row at a time', () => {
	const game = floating([]);
	assert.deepEqual([game.active.x, game.active.y], [3, BOTTOM_ROW]);
	game.float(game.stepSeconds);
	assert.equal(game.active.y, BOTTOM_ROW - 1);
});

test('a piece stays inside the walls', () => {
	const game = floating([]);
	steerToWall(game, -1);
	assert.equal(game.active.x, 0);
	steerToWall(game, 1);
	assert.equal(game.active.x, 6);
});

test('a piece turns, and moves away from a wall to make room', () => {
	const game = floating([]);
	assert.equal(game.turnActive(), true);
	assert.deepEqual([game.active.w, game.active.h], [1, 3]);
	steerToWall(game, 1);
	assert.equal(game.active.x, 8);
	assert.equal(game.turnActive(), true);
	assert.equal(game.active.x, 6);
});

test('a lift moves the piece up one row, and stops under the stack', () => {
	const game = floating(['#########']);
	assert.equal(game.lift(), true);
	assert.equal(game.active.y, BOTTOM_ROW - 1);
	while (game.lift());
	assert.equal(game.active.y, 1);
	assert.equal(game.restingRow(), 1);
});

// ---- the wait before it sticks ----

test('a piece sticks after it touches the stack for 0.45 seconds', () => {
	const game = floating(['####.####']);
	game.sendUp();
	assert.equal(game.active.y, 1);
	assert.equal(game.float(0.44), false);
	assert.equal(game.float(0.02), true);
	assert.equal(game.lock().length, 3);
	assert.equal(game.active, null);
});

test('moving a piece starts its wait again, at most 12 times', () => {
	const game = floating(['####.####']);
	game.sendUp();
	let moves = 0;
	while (!game.float(0.4)) {
		assert.ok(game.steer(moves % 2 ? -1 : 1));
		moves++;
	}
	assert.equal(moves, 12 + 1, '12 moves that help, and one that does not');
});

// ---- rows ----

test('a full row clears for 100 points, and the rows below move up with their gaps', () => {
	const game = board([GAP_AT_END, '1.2......']);
	const step = lockAndClear(game, ['#'], 8, 0);
	assert.deepEqual([step.lines, step.points, step.glints, step.cleared.length], [1, 100, 0, 9]);
	assert.deepEqual(wellRows(game).slice(0, 2), ['1.2......', '.........']);
});

test('two rows at once pay 300 points and 1 Plunk', () => {
	const step = lockAndClear(board([GAP_AT_END, GAP_AT_END, '#........']), ['#', '#'], 8, 0);
	assert.deepEqual([step.lines, step.points, step.glints], [2, 300, 1]);
});

test('an empty well pays 10 Plunks more', () => {
	const step = lockAndClear(board([GAP_AT_END]), ['#'], 8, 0);
	assert.deepEqual([step.allClear, step.glints], [true, 10]);
});

// ---- levels ----

test('the level goes up with the cleared rows, and stops at 15', () => {
	assert.deepEqual([0, 4, 5, 20, 60, 110, 999].map((rows) => levelAfter(rows).level), [1, 1, 2, 5, 10, 15, LAST_LEVEL]);
	assert.deepEqual([levelAfter(3).rowsLeft, levelAfter(110).rowsLeft], [2, 0]);
	assert.deepEqual(levelAfter(8, START_SPEEDS.quick.level), { level: 6, rowsLeft: 8 });
});

test('the rows a game clears count to its level', () => {
	const game = board([]);
	for (let row = 1; row <= 5; row++) {
		assert.equal(game.level, 1);
		fillWell(game, [GAP_AT_END, '#........']);
		lockAndClear(game, ['#'], 8, 0);
	}
	assert.equal(game.level, 2);
});

test('each level is faster, and level 10 pays 1.9 times', () => {
	for (let level = 2; level <= LAST_LEVEL; level++) assert.ok(stepSecondsAt(level) < stepSecondsAt(level - 1));
	const game = board([GAP_AT_END, '#........'], { startLevel: START_SPEEDS.wild.level });
	assert.equal(game.level, 10);
	assert.equal(lockAndClear(game, ['#'], 8, 0).points, 190);
});

// ---- the meter ----

test('rows fill the meter, and a full meter earns a power-up', () => {
	const game = board([]);
	for (let turn = 0; turn < 9; turn++) assert.equal(game.finishTurn(1), null);
	assert.equal(game.finishTurn(0), null);
	assert.ok(game.finishTurn(2).kind);
	assert.deepEqual([game.meter.points, game.meter.need], [2, 12], 'points left over stay, and the next one needs more');
});

test('more rows at once fill the meter faster', () => {
	const pointsFor = (rows) => {
		const game = board([]);
		game.finishTurn(rows);
		return game.meter.points;
	};
	assert.deepEqual([1, 2, 3, 4].map(pointsFor), [1, 3, 5, 8]);
});

test('with a full bag the meter waits, and pays when the bag has room', () => {
	const game = board([]);
	game.bag = Array(game.bagSize).fill('slow');
	game.finishTurn(4);
	assert.equal(game.finishTurn(4), null);
	assert.equal(game.bag.length, game.bagSize);
	game.bag.pop();
	assert.ok(game.finishTurn(0).kind);
	assert.equal(game.meter.points, 0);
});

test('the stronger power-ups come less often, and never twice in a row', () => {
	const game = board([]);
	const counts = { bomb: 0, slow: 0, clear: 0 };
	let last = null;
	for (let i = 0; i < 6000; i++) {
		game.bag = [];
		game.meter.points = game.meter.need;
		const { kind } = game.finishTurn(0);
		assert.notEqual(kind, last);
		last = kind;
		counts[kind]++;
	}
	assert.deepEqual(Object.keys(RISE_POWERS), Object.keys(counts));
	assert.ok(counts.bomb > counts.slow && counts.slow > counts.clear, JSON.stringify(counts));
});

// ---- power-ups ----

test('a Bomb takes the place of the piece, and clears 5 by 5 cells where it stops', () => {
	const game = board(Array(4).fill('######...'));
	game.bag = ['bomb'];
	game.active = { ...pieceFrom(['###']), x: 2, y: 10 };
	assert.equal(game.useBomb(), true);
	assert.deepEqual([game.active.w, game.active.x, game.bag.length], [1, 3, 0]);
	game.sendUp();
	assert.equal(game.active.y, 4);
	game.lock();
	const step = game.resolveStep();
	assert.deepEqual([step.lines, step.cleared.length], [0, 11], '5 blocks in each of 2 rows, and the bomb');
	assert.equal(game.blockCount(), 24 - 10);
	assert.equal(game.resolveStep(), null, 'it goes off once');
});

test('a Slow makes the piece float slower for 10 seconds', () => {
	const game = floating([]);
	game.bag = ['slow'];
	const normalWait = game.secondsToNextMove;
	assert.equal(game.useSlow(), true);
	assert.ok(game.secondsToNextMove > normalWait * 2);
	game.float(normalWait * 2);
	assert.equal(game.active.y, BOTTOM_ROW, 'without the Slow it would be 2 rows higher');
	game.float(SLOW_SECONDS);
	assert.equal(game.slowLeft, 0);
	assert.equal(game.stepSeconds, normalWait);
});

test('a Clear takes the 2 fullest rows, for 10 points a block', () => {
	const game = board(['1111.....', '2........', '333333...']);
	game.bag = ['clear'];
	assert.equal(game.useClear(), true);
	const step = game.resolveStep();
	assert.deepEqual([step.cleared.length, step.lines, step.points], [10, 0, 100]);
	assert.equal(wellRows(game)[0], '2........', 'the row that is left moves up');
	assert.equal(game.rowsCleared, 0, 'these rows do not count to the level');
});

test('rows that move up after a Clear never land on the floating piece', () => {
	// The piece floats in a hole. The two rows above it clear, and the rows below move up onto it.
	const game = board(['########.', '########.', '####.....', '#######..', '######...', '######...']);
	game.active = { ...pieceFrom(['###']), x: 5, y: 2 };
	game.bag = ['clear'];
	game.useClear();
	game.resolveStep();
	assert.ok(game.hasRoom(game.active));
	const blocksBefore = game.blockCount();
	game.sendUp();
	game.lock();
	assert.equal(game.blockCount(), blocksBefore + 3, 'no block is lost');
});

// ---- hold ----

test('a hold keeps the piece and brings in the next one, once for each piece', () => {
	const game = floating([]);
	const [first, second] = [game.active.id, game.pieces[0].id];
	game.float(game.stepSeconds * 3);
	assert.equal(game.hold(), true);
	assert.deepEqual([game.held.id, game.active.id], [first, second]);
	assert.equal(game.active.y + game.active.h, game.rows, 'it comes in at the bottom');
	assert.equal(game.hold(), false);
});

test('a second hold swaps with the held piece, and the next piece stays', () => {
	const game = floating([]);
	const first = game.active.id;
	game.hold();
	game.sendUp();
	game.lock();
	game.spawn();
	const [third, next] = [game.active.id, game.pieces[0].id];
	assert.equal(game.hold(), true);
	assert.deepEqual([game.active.id, game.held.id, game.pieces[0].id], [first, third, next]);
});

// ---- the end of a game ----

test('the game is over when a new piece has no room, and Keep going makes room once', () => {
	const game = board(Array(16).fill('#.#######'));
	assert.equal(game.spawn(), false);
	assert.equal(game.stuck, true);
	assert.ok(game.useSecondWind().length > 0);
	assert.equal(game.spawn(), true);
	assert.equal(game.stuck, false);
	assert.equal(game.canSecondWind, false);
});
