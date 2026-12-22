// The rules of Kersplat: matches, gravity, landing, points, the tray and the end of a game.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ColorsGame, SECOND_WIND_ROWS } from '../src/js/rules/colors/colors-game.js';
import { dailySeed } from '../src/js/rules/random.js';
import { drawPower } from '../src/js/rules/colors/color-powers.js';
import { REROLL_COST, REROLL_STEP } from '../src/js/shop/prices.js';
import { fillWell, colorPiece, pieceFrom, wellRows } from './test-boards.js';

const smallGame = (options = {}) => new ColorsGame({ lab: { grid: 'small' }, seed: 1, ...options }); // 6 columns, 8 rows
const board = (rows) => fillWell(smallGame(), rows);
const groupSizes = (rows) => board(rows).findGroups().map((group) => group.cells.size);
/** Rows for columns of these heights. The colors make no match. */
const columnsOf = (...heights) => Array.from({ length: 8 }, (_, y) => heights.map((height, x) => (y < height ? (x + y) % 5 : '.')).join('').padEnd(6, '.'));

const TEE = colorPiece(['012', '.3.']);

// ---- matches ----

test('3 or more touching blocks of one color match, in any shape', () => {
	assert.deepEqual(groupSizes(['000...']), [3]);
	assert.deepEqual(groupSizes(['00....', '0.....']), [3]);
	assert.deepEqual(groupSizes(['00....', '.0....', '.00...']), [5]);
});

test('2 blocks, or blocks that only touch at a corner, do not match', () => {
	assert.deepEqual(groupSizes(['00....']), []);
	assert.deepEqual(groupSizes(['0.....', '.0....', '..0...']), []);
	assert.deepEqual(groupSizes(['00....', '..0...']), []);
});

test('blocks rise into the gap after a clear', () => {
	const game = board(['1.....', '000...', '2.....', '3.....']);
	assert.equal(game.resolveStep().cleared.length, 3);
	assert.deepEqual(wellRows(game).slice(0, 4), ['1.....', '2.....', '3.....', '......']);
});

test('a clear can bring blocks together and start a chain', () => {
	const game = board(['1.....', '000...', '11....']);
	game.resolveStep(1);
	assert.equal(game.resolveStep(2).cleared.length, 3);
	assert.equal(game.resolveStep(3), null);
});

// ---- points and Plunks ----

test('the chain step and the group size multiply the points', () => {
	assert.equal(board(['111111']).resolveStep(2).points, 6 * 10 * 2 * 3);
});

test('each group pays by its own size', () => {
	assert.equal(board(['111222']).resolveStep(1).points, 6 * 10);
});

test('a big group and a chain step pay Plunks, and the game keeps the total', () => {
	const game = board(['11111.']);
	assert.equal(game.resolveStep(1).glints, 1);
	assert.equal(game.glints, 1);
	assert.equal(board(['111...']).resolveStep(2).glints, 1);
});

test('an empty well pays 1,000 points and 10 Plunks more', () => {
	const step = board(['111222', '11.222']).resolveStep(1); // groups of 5 and 6
	assert.equal(step.allClear, true);
	assert.equal(step.points, 5 * 10 * 2 + 6 * 10 * 3 + 1000);
	assert.equal(step.glints, 2 + 10);
});

test('an empty well pays nothing more when it had only a few blocks', () => {
	const step = board(['111...']).resolveStep(1);
	assert.deepEqual([step.allClear, step.points, step.glints], [false, 30, 0]);
});

// ---- landing ----

test('a piece rises to the ceiling and keeps its shape', () => {
	const game = board([]);
	game.pieces[0] = TEE;
	game.place(0, 1);
	assert.deepEqual(wellRows(game).slice(0, 3), ['.012..', '..3...', '......']);
});

test('a piece fits only when its whole shape has room', () => {
	const game = board(columnsOf(7, 6, 7)); // the stem of the T needs 2 free rows in all three columns
	assert.equal(game.fits(TEE, 0), false);
	assert.equal(game.fits(TEE, 3), true);
	assert.equal(board(columnsOf(6, 6, 6)).fits(TEE, 0), true);
});

test('a piece first rests as one shape, and then its loose blocks rise', () => {
	const game = board([]);
	game.pieces[0] = colorPiece(['.01', '23.']);
	game.placeRigid(0, 0);
	assert.deepEqual(wellRows(game).slice(0, 2), ['.01...', '23....']);
	game.settle();
	assert.deepEqual(wellRows(game).slice(0, 2), ['201...', '.3....']);
});

test('a tall stack holds the whole piece down until it settles', () => {
	const game = board(columnsOf(3));
	game.pieces[0] = colorPiece(['012']);
	game.placeRigid(0, 0);
	assert.equal(wellRows(game)[3], '012...');
	game.settle();
	assert.deepEqual([wellRows(game)[0], wellRows(game)[3]], ['012...', '0.....']);
});

// ---- pieces and colors ----

test('a piece is never all one color', () => {
	const game = smallGame({ seed: 11 });
	for (let i = 0; i < 500; i++) assert.ok(new Set(game.makePiece().cells.map((cell) => cell.color)).size > 1);
});

test('the fifth color joins at turn 20 in Endless, and never in Timed', () => {
	const endless = smallGame();
	const timed = smallGame({ mode: 'timed' });
	endless.turn = timed.turn = 19;
	assert.deepEqual([endless.colors, timed.colors], [4, 4]);
	endless.turn = timed.turn = 20;
	assert.deepEqual([endless.colors, timed.colors], [5, 4]);
});

/** The colors and shapes that a seed deals. The extra random numbers of the power-ups must not change them. */
function dealtPieces(seed, { usesPowers }) {
	const game = new ColorsGame({ seed });
	const dealt = [];
	for (let round = 0; round < 12; round++) {
		dealt.push(...game.pieces.map((piece) => piece.cells));
		if (usesPowers) {
			fillWell(game, ['0123']);
			game.bag = ['remix'];
			game.useRemix();
			drawPower(game);
		}
		game.pieces = [null, null];
		game.refillTray();
	}
	return dealt;
}

test('a seed always deals the same pieces, also when the player uses power-ups', () => {
	assert.deepEqual(dealtPieces(5, { usesPowers: false }), dealtPieces(5, { usesPowers: true }));
});

test('a date always gives the same seed', () => {
	assert.equal(dailySeed('2026-11-07'), dailySeed('2026-11-07'));
	assert.notEqual(dailySeed('2026-11-07'), dailySeed('2026-11-08'));
});

// ---- the tray ----

test('the tray gets new pieces only when every slot is used', () => {
	const game = board([]);
	const [, second] = game.pieces;
	game.place(0, 0);
	assert.deepEqual(game.refillTray(), []);
	assert.deepEqual(game.pieces, [null, second]);
	game.pieces[1] = null;
	assert.deepEqual(game.refillTray(), [0, 1]);
	assert.ok(game.pieces.every(Boolean));
});

test('the Lab can make the tray 3 pieces wide', () => {
	const game = new ColorsGame({ lab: { pieces: 3 }, seed: 42 });
	game.pieces = [null, null, game.pieces[2]];
	assert.deepEqual(game.refillTray(), []);
	game.pieces[2] = null;
	assert.deepEqual(game.refillTray(), [0, 1, 2]);
});

test('a reroll swaps the pieces, keeps an empty slot empty, and costs more each time', () => {
	const game = smallGame();
	const before = game.pieces[1].id;
	game.pieces[0] = null;
	assert.equal(game.rerollCost, REROLL_COST);
	game.reroll();
	assert.equal(game.pieces[0], null);
	assert.notEqual(game.pieces[1].id, before);
	assert.equal(game.rerollCost, REROLL_COST + REROLL_STEP);
});

// ---- the end of a game ----

test('a column is in danger when fewer than 3 rows are free', () => {
	const game = board(columnsOf(5, 6, 8, 0));
	assert.deepEqual([0, 1, 2, 3].map((x) => game.dangerOf(x)), [0, 1, 3, 0]);
});

test('the game is over when no piece fits, unless a Blast can make room', () => {
	const game = board(columnsOf(7, 8, 8, 8, 8, 8));
	game.pieces = [null, pieceFrom(['##'])];
	assert.equal(game.stuck, true);
	game.bag = ['blast'];
	assert.equal(game.stuck, false);
});

test('Keep going clears the lowest rows, once in a game', () => {
	const game = board(columnsOf(7, 7, 7, 7, 7, 7));
	const cleared = game.useSecondWind();
	assert.equal(cleared.length, 6 * SECOND_WIND_ROWS);
	assert.equal(game.height(0), 7 - SECOND_WIND_ROWS);
	assert.equal(game.canSecondWind, false);
	assert.equal(game.useSecondWind(), null);
});

test('Keep going counts its rows from the lowest block', () => {
	const game = board(columnsOf(8, 4, 6));
	game.useSecondWind();
	assert.deepEqual([0, 1, 2].map((x) => game.height(x)), [4, 4, 4]);
});
