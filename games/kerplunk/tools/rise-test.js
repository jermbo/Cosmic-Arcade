// Checks the rules of Rise on hand-made boards. Run: node tools/rise-test.js
import assert from 'node:assert/strict';
import { RiseGame, SLOW_SECONDS } from '../src/js/rules/rise/rise-game.js';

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

// Two rows at once pay 300 points and 1 Plunk, and earn a power-up.
game = board([ALMOST_FULL, ALMOST_FULL, '#........']);
game.active = { id: 902, cells: cellsOf([0, 0], [0, 1]), w: 1, h: 2, x: 8, y: 0 };
game.lock();
step = game.resolveStep();
assert.deepEqual([step.lines, step.points, step.glints], [2, 300, 1]);
assert.ok(game.finishTurn(step.lines).kind);

// Every 5th row earns one too, and pieces get faster every 8 rows.
game = board([]);
game.rowsCleared = 4;
assert.equal(game.finishTurn(1), null);
game.rowsCleared = 5;
assert.ok(game.finishTurn(1).kind);
const slowStep = game.stepSeconds;
game.rowsCleared = 8;
assert.ok(game.stepSeconds < slowStep);
assert.equal(game.level, 2);

// Slow lasts for a while. Swap trades with the next piece. Clear takes the 2 fullest rows.
game = board(['####.....', '#........', '######...']);
game.bag = ['slow', 'swap', 'clear'];
game.pieces[0] = flatLine();
game.spawn();
assert.equal(game.useSlow(), true);
assert.equal(game.slowLeft, SLOW_SECONDS);
const before = [game.active.id, game.pieces[0].id];
assert.equal(game.useSwap(), true);
assert.deepEqual([game.pieces[0].id, game.active.id], before);
assert.equal(game.useClear(), true);
step = game.resolveStep();
assert.deepEqual([step.cleared.length, step.lines, step.points], [10, 0, 100]);
assert.equal(game.blockCount(), 1);
assert.ok(game.get(0, 0), 'the row that is left moves up to the ceiling');
assert.equal(game.bag.length, 0);

// No room for a new piece ends the game. Keep going makes room again, once.
game = board(Array(16).fill('#.#######'));
assert.equal(game.spawn(), false);
assert.equal(game.stuck, true);
assert.ok(game.useSecondWind().length > 0);
assert.equal(game.spawn(), true);
assert.equal(game.stuck, false);
assert.equal(game.canSecondWind, false);
console.log('Rise rules: ok');
