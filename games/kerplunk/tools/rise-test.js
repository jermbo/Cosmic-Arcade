// Checks the rules of Rise on hand-made boards. Run: node tools/rise-test.js
import assert from 'node:assert/strict';
import { RiseGame, SLOW_SECONDS } from '../src/js/rules/rise/rise-game.js';
import { levelAfter, stepSecondsAt, LAST_LEVEL, START_SPEEDS } from '../src/js/rules/rise/rise-levels.js';

/** rows are listed from the ceiling down: '.' is empty, '#' is a block. */
function board(rows, seed = 1) {
	const game = new RiseGame({ seed });
	rows.forEach((line, y) => [...line].forEach((mark, x) => mark === '#' && (game.grid[game.index(x, y)] = game.makeBlock(0))));
	return game;
}
const cellsOf = (...cells) => cells.map(([dx, dy]) => ({ dx, dy, color: 1 }));
const flatLine = () => ({ id: 900, cells: cellsOf([0, 0], [1, 0], [2, 0]), w: 3, h: 1 });
const block = () => ({ id: 901, cells: cellsOf([0, 0]), w: 1, h: 1 });
const ALMOST_FULL = '########.';

// A new piece comes in at the bottom and floats up one row at a time.
let game = board([]);
game.pieces[0] = flatLine();
assert.equal(game.spawn(), true);
assert.deepEqual([game.active.x, game.active.y], [3, 15]);
game.float(game.stepSeconds);
assert.equal(game.active.y, 14);

// It stays inside the walls.
for (let i = 0; i < 20; i++) game.steer(-1);
assert.equal(game.active.x, 0);
assert.equal(game.steer(-1), false);

// It turns, and moves over when a wall is in the way.
assert.equal(game.turnActive(), true);
assert.deepEqual([game.active.w, game.active.h], [1, 3]);
for (let i = 0; i < 20; i++) game.steer(1);
assert.equal(game.active.x, 8);
assert.equal(game.turnActive(), true, 'it moves away from the wall to turn');
assert.ok(game.active.x + game.active.w <= game.cols);

// It sticks under the stack, after a short wait.
game = board(['#########'.replace('#', '.')]);
game.pieces[0] = flatLine();
game.spawn();
game.sendUp();
assert.equal(game.active.y, 1);
assert.equal(game.float(0.2), false, 'there is still time to move');
assert.equal(game.float(0.4), true);
assert.equal(game.lock().length, 3);
assert.equal(game.active, null);

// A full row clears, and the rows below it move up with their gaps.
game = board([ALMOST_FULL, '#.#......']);
game.active = { ...block(), x: 8, y: 0 };
game.lock();
let step = game.resolveStep();
assert.deepEqual([step.lines, step.points, step.glints, step.cleared.length], [1, 100, 0, 9]);
assert.ok(game.get(0, 0) && !game.get(1, 0) && game.get(2, 0) && !game.get(0, 1));

// Two rows at once pay 300 points and 1 Plunk, and fill the meter.
game = board([ALMOST_FULL, ALMOST_FULL, '#........']);
game.active = { id: 902, cells: cellsOf([0, 0], [0, 1]), w: 1, h: 2, x: 8, y: 0 };
game.lock();
step = game.resolveStep();
assert.deepEqual([step.lines, step.points, step.glints], [2, 300, 1]);

// Rows fill the meter: 1, 3, 5 or 8 points. A full meter earns a power-up, and the next one needs more.
game = board([]);
for (let i = 0; i < 9; i++) assert.equal(game.finishTurn(1), null);
assert.equal(game.finishTurn(0), null);
assert.ok(game.finishTurn(2).kind);
assert.deepEqual([game.meter.points, game.meter.need], [2, 12], 'points left over stay');
assert.equal(game.finishTurn(4), null);
assert.ok(game.finishTurn(4).kind);

// With a full bag, the meter waits. It pays as soon as the bag has room.
game = board([]);
game.bag = Array(game.bagSize).fill('slow');
assert.equal(game.finishTurn(4), null);
assert.equal(game.finishTurn(4), null);
assert.equal(game.bag.length, game.bagSize);
game.bag.pop();
assert.ok(game.finishTurn(0).kind);
assert.equal(game.meter.points, 0);

// Levels: faster, better paid, and the last one is 15. The player can start higher.
assert.deepEqual([0, 4, 5, 20, 60, 110, 999].map((rows) => levelAfter(rows).level), [1, 1, 2, 5, 10, 15, 15]);
assert.deepEqual([levelAfter(3).rowsLeft, levelAfter(110).rowsLeft], [2, 0]);
assert.deepEqual(levelAfter(8, START_SPEEDS.quick.level), { level: 6, rowsLeft: 8 });
for (let level = 2; level <= LAST_LEVEL; level++) assert.ok(stepSecondsAt(level) < stepSecondsAt(level - 1));
game = new RiseGame({ seed: 1, startLevel: START_SPEEDS.wild.level });
assert.equal(game.level, 10);
for (let x = 0; x < 9; x++) game.grid[game.index(x, 0)] = game.makeBlock(0);
assert.equal(game.resolveStep().points, 190, 'level 10 pays 1.9 times');

// A Bomb takes the place of the piece, and clears the 5 by 5 cells around where it stops.
game = board(Array(4).fill('######...'));
game.bag = ['bomb'];
game.active = { id: 903, cells: cellsOf([0, 0], [1, 0], [2, 0]), w: 3, h: 1, x: 2, y: 10 };
assert.equal(game.useBomb(), true);
assert.deepEqual([game.active.w, game.active.x, game.bag.length], [1, 3, 0]);
game.sendUp();
assert.equal(game.active.y, 4);
game.lock();
step = game.resolveStep();
assert.deepEqual([step.lines, step.cleared.length], [0, 11], '5 blocks in each of 2 rows, and the bomb');
assert.equal(game.blockCount(), 24 - 10);
assert.equal(game.resolveStep(), null, 'it goes off once');

// Slow lasts for a while. Clear takes the 2 fullest rows.
game = board(['####.....', '#........', '######...']);
game.bag = ['slow', 'clear'];
game.pieces[0] = flatLine();
game.spawn();
assert.equal(game.useSlow(), true);
assert.equal(game.slowLeft, SLOW_SECONDS);
assert.equal(game.useClear(), true);
step = game.resolveStep();
assert.deepEqual([step.cleared.length, step.lines, step.points], [10, 0, 100]);
assert.equal(game.blockCount(), 1);
assert.ok(game.get(0, 0), 'the row that is left moves up to the ceiling');
assert.equal(game.bag.length, 0);

// Hold keeps a piece for later: first the next piece comes in, after that the held one. Once for each piece.
game = board([]);
game.pieces[0] = flatLine();
game.spawn();
const nextId = game.pieces[0].id;
game.float(game.stepSeconds * 3);
assert.equal(game.hold(), true);
assert.deepEqual([game.held.id, game.active.id], [900, nextId]);
assert.equal(game.active.y + game.active.h, game.rows, 'it comes in at the bottom');
assert.equal(game.hold(), false, 'only once for each piece');
game.sendUp();
game.lock();
game.spawn();
const third = game.active.id;
const waiting = game.pieces[0].id;
assert.equal(game.hold(), true);
assert.deepEqual([game.active.id, game.held.id, game.pieces[0].id], [900, third, waiting]);

// A lift moves up one row, and stops under the stack.
const rowBefore = game.active.y;
assert.equal(game.lift(), true);
assert.equal(game.active.y, rowBefore - 1);
const stop = game.restingRow();
while (game.lift());
assert.equal(game.active.y, stop);

// No room for a new piece ends the game. Keep going makes room again, once.
game = board(Array(16).fill('#.#######'));
assert.equal(game.spawn(), false);
assert.equal(game.stuck, true);
assert.ok(game.useSecondWind().length > 0);
assert.equal(game.spawn(), true);
assert.equal(game.stuck, false);
assert.equal(game.canSecondWind, false);
console.log('Rise rules: ok');
