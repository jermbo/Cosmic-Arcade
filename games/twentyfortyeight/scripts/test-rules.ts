// Checks the rules of every mode, then lets a bot play and checks the board after each turn.
// Run: npm test -w twentyfortyeight
import assert from 'node:assert/strict';
import { TILE_SETS } from '../src/app/tiles.ts';
import { growBoard, slideBoard, tileAt } from '../src/core/board.ts';
import { crackIce, freezeOne } from '../src/core/frost.ts';
import { canUndo, isOver, move, newGame, pickSide, sendTile, undo, usePower } from '../src/core/game.ts';
import { MODE_IDS } from '../src/core/modes.ts';
import { applyPower, canUse, slotsFor } from '../src/core/powers.ts';
import { Dice } from '../src/core/rng.ts';
import { FROST, GROW_GOALS, POWERS, UNDOS } from '../src/core/tuning.ts';
import type { Board, Dir, Game } from '../src/core/types.ts';
import { playOut } from './bot.ts';

/** Reads a board from rows. 0 is empty, 'w' is wild, and '8*' is an 8 with ice. */
function boardOf(rows: (number | string)[][]): Board {
	let id = 1;
	const tiles = rows.flatMap((cells, row) =>
		cells.flatMap((cell, col) => {
			if (!cell) return [];
			const text = String(cell);
			return [{ id: id++, row, col, value: parseInt(text, 10) || 0, wild: text === 'w', ice: text.endsWith('*') ? 1 : 0 }];
		}),
	);
	return { rows: rows.length, cols: rows[0].length, tiles };
}

function show(board: Board): (number | string)[][] {
	return Array.from({ length: board.rows }, (_, r) =>
		Array.from({ length: board.cols }, (_, c) => {
			const t = tileAt(board, r, c);
			return !t ? 0 : t.wild ? 'w' : t.ice ? `${t.value}*` : t.value;
		}),
	);
}

const slid = (row: (number | string)[], dir: Dir) => show(slideBoard(boardOf([row]), dir, 100).board)[0];

const tests: Record<string, () => void> = {
	'tiles slide and join once'() {
		assert.deepEqual(slid([0, 2, 0, 2], 'left'), [4, 0, 0, 0]);
		assert.deepEqual(slid([2, 2, 2, 2], 'left'), [4, 4, 0, 0]);
		assert.deepEqual(slid([2, 2, 4, 0], 'left'), [4, 4, 0, 0]);
		assert.deepEqual(slid([2, 2, 2, 0], 'right'), [0, 0, 2, 4]);
		assert.equal(slideBoard(boardOf([[2, 4, 8, 16]]), 'left', 100).changed, false);
	},
	'columns work too'() {
		const board = boardOf([[2], [0], [2], [4]]);
		assert.deepEqual(show(slideBoard(board, 'up', 100).board), [[4], [4], [0], [0]]);
		assert.deepEqual(show(slideBoard(board, 'down', 100).board), [[0], [0], [4], [4]]);
	},
	'ice is a wall'() {
		assert.deepEqual(slid([2, '2*', 0, 2], 'left'), [2, '2*', 2, 0]);
		assert.deepEqual(slid([2, 0, '8*', 2], 'right'), [0, 2, '8*', 2]);
	},
	'a wild tile joins with any number, but not with a wild tile'() {
		assert.deepEqual(slid(['w', 0, 64, 0], 'left'), [128, 0, 0, 0]);
		assert.deepEqual(slid([8, 'w', 8, 0], 'left'), [16, 8, 0, 0]);
		assert.deepEqual(slid(['w', 'w', 0, 0], 'left'), ['w', 'w', 0, 0]);
	},
	'a join cracks only the ice beside it'() {
		const joins = [{ from: [8, 9] as [number, number], tile: { id: 10, row: 0, col: 1, value: 4, wild: false, ice: 0 } }];
		const out = crackIce(boardOf([['2*', 0, '4*'], [0, '8*', 0], [0, 0, '16*']]), joins);
		assert.deepEqual(show(out.board), [[2, 0, 4], [0, 8, 0], [0, 0, '16*']]);
	},
	'frost spares the biggest tile and stops at its limit'() {
		for (let seed = 0; seed < 50; seed++) {
			let board = boardOf([[2, 4, 8, 64], [2, 4, 8, 16]]);
			for (let i = 0; i < 10; i++) board = freezeOne(board, 0, new Dice(seed + i)).board;
			assert.equal(board.tiles.filter((t) => t.ice).length, FROST.most);
			assert.equal(board.tiles.find((t) => t.value === 64)!.ice, 0);
		}
	},
	'the magnet joins 2 or 4 equal tiles and leaves the rest'() {
		const board = boardOf([[8, 0, 8], [2, 8, 4]]);
		const out = applyPower('magnet', board, tileAt(board, 1, 1)!, 100);
		assert.equal(tileAt(out.board, 1, 1)!.value, 16);
		assert.equal(out.board.tiles.filter((t) => t.value === 8).length, 1);
		assert.equal(canUse('magnet', board, tileAt(board, 1, 0)!), false);
	},
	'a swap trades two tiles and is not a move'() {
		const board = boardOf([[8, 0, 'w'], [2, 8, 4]]);
		const game: Game = { ...newGame('wild', 1), boards: [board], nextId: 100, powers: { hand: ['swap'], bag: [] } };
		const at = (row: number, col: number) => tileAt(board, row, col)!;
		assert.equal(usePower(game, 0, at(0, 0)), null, 'it needs two tiles');
		assert.equal(usePower(game, 0, at(0, 0), at(0, 0)), null, 'not the same tile twice');
		assert.equal(usePower(game, 0, at(0, 0), at(1, 1)), null, 'two equal tiles would change nothing');
		const used = usePower(game, 0, at(0, 2), at(1, 0))!.game;
		assert.deepEqual(show(used.boards[0]), [[8, 0, 2], ['w', 8, 4]]);
		assert.deepEqual([used.powers!.hand.length, used.moves, used.score], [0, game.moves, game.score]);
		checkBoards(used);
		assert.deepEqual(show(undo(used).boards[0]), show(board));
	},
	'the big tile opens one more slot, and can fill it at once'() {
		const half = POWERS.extraSlotAt / 2;
		const full: Game['powers'] = { hand: ['wild', 'bubble', 'magnet'], bag: ['swap'] };
		const start = (value: number): Game => ({ ...newGame('wild', 1), boards: [boardOf([[value, value, 0, 0], [0, 0, 0, 0]])], top: value, nextId: 100, powers: full });
		const small = move(start(half / 2), 'left')!.game;
		assert.deepEqual([slotsFor(small.top), small.powers!.hand.length], [POWERS.slots, POWERS.slots]);
		const big = move(start(half), 'left')!.game;
		assert.deepEqual([slotsFor(big.top), big.powers!.hand], [POWERS.slots + 1, ['wild', 'bubble', 'magnet', 'swap']]);
		assert.equal(slotsFor(undo(big).top), POWERS.slots);
	},
	'the board grows on the chosen side'() {
		const board = boardOf([[2, 4], [8, 16]]);
		assert.deepEqual(show(growBoard(board, 'left')), [[0, 2, 4], [0, 8, 16]]);
		assert.deepEqual(show(growBoard(board, 'up')), [[0, 0], [2, 4], [8, 16]]);
		assert.deepEqual(show(growBoard(board, 'right')), [[2, 4, 0], [8, 16, 0]]);
	},
	'a full board waits for a side before the game can end'() {
		const goal = GROW_GOALS[0];
		const half = goal / 2;
		const game: Game = { ...newGame('grow', 1), boards: [boardOf([[half, half, 2], [4, 8, 4], [2, 4, 8]])] };
		const after = move(game, 'left')!.game;
		assert.equal(after.grow!.picking, true);
		assert.equal(isOver(after), false);
		assert.equal(move(after, 'left'), null);
		const grown = pickSide(after, 'right');
		assert.deepEqual([grown.boards[0].rows, grown.boards[0].cols, grown.grow!.picking], [3, 4, false]);
	},
	'an order takes the tile, pays, and is replaced in the same place'() {
		const start = newGame('orders', 5);
		const wanted = start.orders!.open[1];
		const game: Game = { ...start, boards: [boardOf([[wanted.value, 2, 4, 2], [4, 2, 4, 2], [2, 4, 2, 4], [4, 2, 4, 2]])] };
		assert.equal(isOver(game), false);
		const sent = sendTile(game, tileAt(game.boards[0], 0, 0)!)!;
		assert.equal(sent.coins, wanted.coins);
		assert.equal(tileAt(sent.game.boards[0], 0, 0), undefined);
		assert.equal(sent.game.orders!.open[0].id, start.orders!.open[0].id);
		assert.notEqual(sent.game.orders!.open[1].id, wanted.id);
		assert.notEqual(sent.game.orders!.open[0].value, sent.game.orders!.open[1].value);
	},
	'a power in hand keeps a stuck game alive'() {
		const stuck = boardOf([[2, 4, 2, 4], [4, 2, 4, 2], [2, 4, 2, 4], [4, 2, 4, 2]]);
		const game: Game = { ...newGame('wild', 1), boards: [stuck], nextId: 100 };
		assert.equal(isOver(game), true);
		const armed: Game = { ...game, powers: { hand: ['wild'], bag: [] } };
		assert.equal(isOver(armed), false);
		const used = usePower(armed, 0, stuck.tiles[0])!.game;
		assert.deepEqual(used.powers!.hand, []);
		assert.equal(isOver(used), false);
	},
	'undo goes back exactly, and only a few times'() {
		for (const mode of MODE_IDS) {
			const start = newGame(mode, 3);
			let game = start;
			for (const dir of ['left', 'up', 'right', 'down', 'left', 'up'] as Dir[]) {
				const next = move(game, dir)?.game;
				if (!next) continue;
				const back = undo(next);
				assert.deepEqual(back.boards, game.boards);
				assert.equal(back.score, game.score);
				assert.deepEqual(move(back, dir)!.game.boards, next.boards, 'the same move gives the same new tile');
				game = next;
			}
			let undone = 0;
			while (canUndo(game)) {
				game = undo(game);
				undone++;
			}
			assert.equal(undone, UNDOS);
		}
	},
	'the board stays sound through whole bot games'() {
		for (const mode of MODE_IDS) {
			for (let seed = 1; seed <= 3; seed++) {
				playOut(mode, seed, checkBoards, 250);
			}
		}
	},
	'dark numbers read on every tile color'() {
		for (const set of TILE_SETS) {
			for (const color of set.colors) {
				if (color.startsWith('#')) assert.ok(contrast(color, '#2b2430') >= 4.5, `${set.name} ${color} has a contrast of ${contrast(color, '#2b2430').toFixed(2)}`);
			}
		}
	},
};

function checkBoards(game: Game) {
	const ids = new Set<number>();
	for (const board of game.boards) {
		const cells = new Set(board.tiles.map((t) => `${t.row},${t.col}`));
		assert.equal(cells.size, board.tiles.length, 'two tiles share a cell');
		board.tiles.forEach((t, i) => {
			assert.ok(t.row >= 0 && t.row < board.rows && t.col >= 0 && t.col < board.cols, 'a tile is off the board');
			assert.ok(t.wild || Number.isInteger(Math.log2(t.value)), 'a value is not a power of two');
			assert.ok(i === 0 || board.tiles[i - 1].id < t.id, 'tiles are not in order of id');
			assert.ok(!ids.has(t.id), 'an id is used twice');
			ids.add(t.id);
		});
	}
}

function light(hex: string): number {
	const [r, g, b] = [1, 3, 5].map((i) => {
		const c = parseInt(hex.slice(i, i + 2), 16) / 255;
		return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
	});
	return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
	const [hi, lo] = [light(a), light(b)].sort((x, y) => y - x);
	return (hi + 0.05) / (lo + 0.05);
}

for (const [name, run] of Object.entries(tests)) {
	run();
	console.log(`ok  ${name}`);
}
