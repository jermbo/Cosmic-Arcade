// The power-ups of Kersplat: how they are earned, what they do, and how they act by themselves.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ColorsGame } from '../src/js/rules/colors/colors-game.js';
import { BAG_SIZE } from '../src/js/rules/game.js';
import { POWER_KINDS, REWARD_CHAIN, REWARD_GROUP, drawPower, earnsReward, bestPrismColor, clearedBy, autoUse } from '../src/js/rules/colors/color-powers.js';
import { paintedPiece } from '../src/js/rules/pieces.js';
import { fillWell, colorPiece, seedsUpTo } from './test-boards.js';

const board = (rows, options = {}) => fillWell(new ColorsGame({ lab: { grid: 'small' }, seed: 1, ...options }), rows);

// ---- earning ----

test('a long chain or a big group earns a power-up', () => {
	assert.equal(earnsReward(REWARD_CHAIN - 1, REWARD_GROUP - 1), false);
	assert.equal(earnsReward(REWARD_CHAIN, 0), true);
	assert.equal(earnsReward(1, REWARD_GROUP), true);
	assert.equal(board([]).awardChain(1, 3), null);
});

test('the deck deals each kind once before it repeats, and never the same one twice in a row', () => {
	for (const seed of seedsUpTo(8)) {
		const game = board([], { seed });
		const drawn = Array.from({ length: POWER_KINDS.length * 6 }, () => drawPower(game));
		for (let i = 0; i < drawn.length; i += POWER_KINDS.length) {
			assert.deepEqual(drawn.slice(i, i + POWER_KINDS.length).sort(), [...POWER_KINDS].sort());
		}
		assert.ok(drawn.every((kind, i) => kind !== drawn[i - 1]));
	}
});

test('a full bag loses the reward, and the deck keeps its card', () => {
	const game = board([]);
	for (let i = 0; i < BAG_SIZE; i++) assert.equal(game.awardChain(REWARD_CHAIN).lost, false);
	const deckBefore = [...game.deck];
	assert.deepEqual(game.awardChain(REWARD_CHAIN), { kind: null, lost: true });
	assert.deepEqual(game.deck, deckBefore);
	assert.equal(game.bag.length, BAG_SIZE);
});

// ---- what they do ----

test('a Prism paints a tray piece one color, and is used up', () => {
	const game = board([]);
	const { id } = game.pieces[0];
	game.bag = ['prism'];
	assert.equal(game.usePrism(0, 2), true);
	assert.ok(game.pieces[0].cells.every((cell) => cell.color === 2));
	assert.notEqual(game.pieces[0].id, id);
	assert.equal(game.usePrism(0, 1), false);
});

test('a Blast clears 3 by 3 blocks, once', () => {
	const game = board(['0123..', '1230..', '2301..', '3012..']);
	game.bag = ['blast'];
	assert.equal(game.useBlast(1, 1), true);
	assert.equal(game.resolveStep().cleared.length, 9);
	assert.equal(game.blockCount(), 7);
	assert.equal(game.pendingBlast, null);
	assert.equal(game.useBlast(1, 1), false);
});

test('a Blast on empty cells is refused and stays in the bag', () => {
	const game = board(['0.....']);
	game.bag = ['blast'];
	assert.equal(game.useBlast(4, 0), false);
	assert.deepEqual(game.bag, ['blast']);
});

test('a Remix moves the blocks around in the same cells, and leaves no match', () => {
	const game = board(['010101', '101010', '010101', '2.3.2.']);
	const blocksOf = () => game.grid.filter(Boolean).sort((a, b) => a.id - b.id);
	const filledCells = () => game.grid.map(Boolean);
	const [blocksBefore, filledBefore, tickBefore] = [blocksOf(), filledCells(), game.tick];
	game.bag = ['remix'];
	const moves = game.useRemix();
	assert.deepEqual(blocksOf(), blocksBefore);
	assert.deepEqual(filledCells(), filledBefore);
	assert.equal(moves.length, blocksBefore.length);
	assert.ok(moves.every(({ block, to }) => game.grid[to] === block));
	assert.ok(moves.filter(({ from, to }) => from !== to).length >= moves.length / 2, 'most blocks move');
	assert.deepEqual(game.findGroups(), []);
	assert.ok(game.tick > tickBefore, 'the board counts as changed, so an old preview is not used');
});

// ---- by themselves ----

test('an automatic Prism paints the whole tray the color with the biggest clear', () => {
	const game = board(['33....'], { mode: 'timed' });
	game.pieces = [colorPiece(['01']), colorPiece(['0'])];
	game.bag = ['prism'];
	assert.equal(game.autoPrism(), 3);
	assert.ok(game.pieces.every((piece) => piece.cells.every((cell) => cell.color === 3)));
	assert.deepEqual(game.bag, []);
});

/** The most blocks that one tray piece can clear when it is painted this color. */
function biggestClear(game, color) {
	const drops = game.pieces.flatMap((piece) => {
		const painted = paintedPiece(piece, color);
		return Array.from({ length: game.cols }, (_, x) => (game.fits(painted, x) ? clearedBy(game, painted, x) : 0));
	});
	return Math.max(...drops);
}

test('no other color beats the color of an automatic Prism, and a tie goes to the first color', () => {
	for (const seed of seedsUpTo(20)) {
		const game = new ColorsGame({ mode: 'timed', seed });
		for (let i = 0; i < 25; i++) game.grid[(i * 7 + seed) % game.grid.length] = game.makeBlock((i * 3 + seed) % 4);
		game.settle();
		game.resolveAll();
		const clears = Array.from({ length: game.colors }, (_, color) => biggestClear(game, color));
		assert.equal(bestPrismColor(game), clears.indexOf(Math.max(...clears)), `seed ${seed}`);
	}
});

test('an automatic Blast takes the place with the most blocks, and on a tie the one nearest the tray', () => {
	const tie = board(['1.....', '1.....', '......', '......', '......', '...2..', '...2..']);
	assert.equal(tie.bestBlastCell().y, 6);
	const game = board(['111...', '111...', '......', '......', '......', '...2..', '...2..']);
	assert.deepEqual(game.bestBlastCell(), { x: 1, y: 1 });
	game.bag = ['blast'];
	assert.equal(autoUse(game, 'blast'), true);
	assert.equal(game.blockCount(), 2);
});
