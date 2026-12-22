// Checks the rules of Lines on hand-made boards. Run: node tools/lines-test.js
import assert from 'node:assert/strict';
import { LinesGame, LINES_POWERS, REWARD_COMBO, COMBO_TRIES, GEM_GLINTS } from '../src/js/rules/lines/lines-game.js';
import { LINES_SHAPES, LONGEST_LINES_SHAPE } from '../src/js/rules/lines/lines-shapes.js';

/** rows are listed from the top down: '.' is empty, '#' is a block. */
function board(rows, seed = 1) {
	const game = new LinesGame({ seed });
	rows.forEach((line, y) => [...line].forEach((mark, x) => mark === '#' && (game.grid[game.index(x, y)] = game.makeBlock(0))));
	return game;
}

function pieceOf(...cells) {
	const w = Math.max(...cells.map(([dx]) => dx)) + 1;
	const h = Math.max(...cells.map(([, dy]) => dy)) + 1;
	return { id: 900, cells: cells.map(([dx, dy]) => ({ dx, dy, color: 1 })), w, h };
}
const single = () => pieceOf([0, 0]);
const FULL = '########';
const ALMOST_FULL = '#######.';

// Every shape has 2 or more blocks and is never too long.
for (const { cells } of LINES_SHAPES.shapes) {
	assert.ok(cells.length >= 2, 'no single block');
	assert.ok(cells.every(([dx, dy]) => dx < LONGEST_LINES_SHAPE && dy < LONGEST_LINES_SHAPE));
}

// A piece goes to any open spot and stays there.
let game = board([]);
game.pieces[0] = pieceOf([0, 0], [1, 0]);
assert.equal(game.placeAt(0, 7, 0), null, 'it does not hang over the edge');
assert.equal(game.placeAt(0, 3, 5).length, 2);
assert.ok(game.get(3, 5) && game.get(4, 5), 'it does not rise');
assert.equal(game.score, 20);
assert.equal(game.resolveStep(), null);

// One row: 100 points, no Plunks, and the other blocks stay.
game = board(['#.......', ALMOST_FULL]);
game.pieces[0] = single();
assert.equal(game.cellsClearedBy(game.pieces[0], 7, 1).size, 8, 'the preview sees the row');
game.placeAt(0, 7, 1);
let step = game.resolveStep();
assert.deepEqual([step.lines, step.points, step.glints, step.cleared.length], [1, 100, 0, 8]);
assert.ok(game.get(0, 0), 'a block outside the row stays');

// A row and a column with one block: 300 points, 1 Plunk, and an empty board pays 10 more.
game = board([ALMOST_FULL, ...Array(7).fill('.......#')]);
game.pieces[0] = single();
game.placeAt(0, 7, 0);
step = game.resolveStep();
assert.deepEqual([step.lines, step.points, step.glints, step.cleared.length, step.allClear], [2, 300, 11, 15, true]);

// The combo multiplies the points of the lines, and ends after some pieces in a row with no clear.
game = board([ALMOST_FULL, ALMOST_FULL.replace('#', '.')]);
game.combo = 2;
game.pieces[0] = single();
game.placeAt(0, 7, 0);
step = game.resolveStep();
assert.deepEqual([step.combo, step.points], [3, 300], 'the third clear pays 3 times');
assert.ok(game.finishTurn(1).kind, 'a combo of 3 earns a power-up');
assert.equal(REWARD_COMBO, 3);
for (let miss = 1; miss < COMBO_TRIES; miss++) assert.equal(game.finishTurn(0), null);
assert.equal(game.combo, 3, 'the combo is still on');
game.finishTurn(0);
assert.equal(game.combo, 0);
game = board([]);
assert.ok(game.finishTurn(2).kind, 'two lines earn a power-up');

// A gem pays Plunks when its block clears.
game = board([ALMOST_FULL, '#.......']);
game.pieces[0] = { ...single(), cells: [{ dx: 0, dy: 0, color: 1, hasGem: true }] };
game.placeAt(0, 7, 0);
step = game.resolveStep();
assert.deepEqual([step.gems, step.glints], [1, GEM_GLINTS]);

// On a full board, a new tray always has a piece that fits. The only gap here is 1 by 2.
for (let seed = 1; seed < 40; seed++) {
	game = board(['..######', ...Array(7).fill(FULL)], seed);
	game.pieces = [null, null, null];
	game.refillTray();
	assert.ok(game.hasMove(), `seed ${seed}`);
}

// The strong power-ups come less often, and never twice in a row.
game = board([], 7);
const counts = { turn: 0, blast: 0, single: 0 };
let last = null;
game.combo = 1;
for (let i = 0; i < 6000; i++) {
	game.bag.length = 0;
	const { kind } = game.finishTurn(2);
	assert.notEqual(kind, last);
	last = kind;
	counts[kind]++;
}
assert.ok(counts.turn > counts.blast && counts.blast > counts.single * 1.5, JSON.stringify(counts));
assert.deepEqual(Object.keys(LINES_POWERS), ['turn', 'blast', 'single']);

// Turn: the first turn spends it, more turns are free, and a square does not spend it.
game = board([]);
game.bag = ['turn'];
game.pieces = [pieceOf([0, 0], [1, 0], [0, 1], [1, 1]), pieceOf([0, 0], [1, 0], [2, 0]), null];
assert.equal(game.useTurn(0), false);
assert.equal(game.turnPiece(1), false, 'no turning without a Turn');
assert.equal(game.useTurn(1), true);
assert.deepEqual([game.pieces[1].w, game.pieces[1].h, game.bag.length], [1, 3, 0]);
assert.equal(game.turnPiece(1), true);
assert.equal(game.pieces[1].w, 3);

// Single makes one block. Blast clears 3 by 3 and pays 10 a block.
game.bag = ['single', 'blast'];
assert.equal(game.useSingle(0), true);
assert.equal(game.pieces[0].cells.length, 1);
game = board(['###', '###', '###', '###']);
game.bag = ['blast'];
assert.equal(game.useBlast(1, 1), true);
step = game.resolveStep();
assert.deepEqual([step.cleared.length, step.points, step.lines], [9, 90, 0]);

// The game ends only when nothing can help. The board has one tall gap of 1 by 3.
game = board(['.#######', '.#######', '.#######', ...Array(5).fill('#######.')].map((line, y) => (y > 2 ? FULL : line)));
game.pieces = [pieceOf([0, 0], [1, 0], [2, 0]), null, null];
assert.equal(game.stuck, true);
game.bag = ['turn'];
assert.equal(game.stuck, false, 'a turned piece fits');
game.pieces = [pieceOf([0, 0], [1, 0], [2, 0], [3, 0]), null, null];
assert.equal(game.stuck, true, 'a turned piece is too long');
for (const kind of ['blast', 'single']) {
	game.bag = [kind];
	assert.equal(game.stuck, false);
}

// Keep going clears 4 by 4 in the middle, once, and always leaves a move.
for (let seed = 1; seed < 40; seed++) {
	game = board(Array(8).fill(FULL), seed);
	assert.equal(game.useSecondWind().length, 16);
	assert.ok(game.hasMove());
	assert.equal(game.useSecondWind(), null);
}
console.log('Lines rules: ok');
