/** A bot that plays like a careful person: it keeps big tiles in a corner and looks a little ahead. */
import { emptyCells, slideBoard } from '../src/core/board.ts';
import { isJammed, isOver, move, newGame, pickSide, sendTile, usePower } from '../src/core/game.ts';
import { orderFor } from '../src/core/orders.ts';
import { canSwap, canUse, slotsFor, swapTiles } from '../src/core/powers.ts';
import type { Board, Dir, Game, ModeId, Tile } from '../src/core/types.ts';

const DIRS: Dir[] = ['down', 'left', 'right', 'up'];

/** Higher is better: free cells, big tiles near one corner, and neighbors that are close in size. */
function worth(board: Board): number {
	let score = emptyCells(board).length * 2.7;
	for (const t of board.tiles) {
		if (t.wild) continue;
		const size = Math.log2(t.value);
		score += size * (t.row / board.rows + (board.cols - t.col) / board.cols) * 0.35;
		for (const other of board.tiles) {
			const besides = (other.row === t.row && other.col === t.col + 1) || (other.col === t.col && other.row === t.row + 1);
			if (besides && !other.wild) score -= Math.abs(size - Math.log2(other.value)) * 0.45;
		}
	}
	return score;
}

/** The best worth after sliding, looking `depth` slides ahead and ignoring new tiles. */
function look(boards: Board[], depth: number): number {
	let best = -Infinity;
	for (const dir of DIRS) {
		const results = boards.map((b) => slideBoard(b, dir, 1e9));
		if (!results.some((r) => r.changed)) continue;
		const after = results.map((r) => r.board);
		const gain = results.reduce((s, r) => s + r.joins.length, 0);
		const here = after.reduce((s, b) => s + worth(b), 0) + gain;
		best = Math.max(best, depth > 1 ? here * 0.4 + look(after, depth - 1) * 0.6 : here);
	}
	return best === -Infinity ? -100 : best;
}

function bestDir(game: Game): Dir {
	let best: Dir = 'down';
	let bestScore = -Infinity;
	for (const dir of DIRS) {
		const results = game.boards.map((b) => slideBoard(b, dir, 1e9));
		if (!results.some((r) => r.changed)) continue;
		const after = results.map((r) => r.board);
		const score = after.reduce((s, b) => s + worth(b), 0) + results.reduce((s, r) => s + r.joins.length, 0) + look(after, 2);
		if (score > bestScore) [best, bestScore] = [dir, score];
	}
	return best;
}

/** The two tiles that make the best board when they trade places. */
function bestSwap(board: Board): [Tile, Tile] {
	let best: [Tile, Tile] | null = null;
	let bestScore = -Infinity;
	for (const a of board.tiles) {
		for (const b of board.tiles) {
			if (a.id > b.id || !canSwap(a, b)) continue;
			const after = swapTiles(board, a, b).board;
			const score = worth(after) + look([after], 1);
			if (score > bestScore) [best, bestScore] = [[a, b], score];
		}
	}
	return best!;
}

/** One action of the bot. Checks nothing: the caller does. */
export function botTurn(game: Game): Game {
	if (game.grow?.picking) return pickSide(game, game.boards[0].rows > game.boards[0].cols ? 'left' : 'up');
	if (game.orders) {
		const tile = game.boards[0].tiles.find((t) => orderFor(game, t));
		if (tile) return sendTile(game, tile)!.game;
	}
	if (game.powers && (isJammed(game) || game.powers.hand.length === slotsFor(game.top))) {
		const [board] = game.boards;
		for (const [place, power] of game.powers.hand.entries()) {
			const small = [...board.tiles].filter((t) => canUse(power, board, t)).sort((a, b) => a.value - b.value);
			const tile = power === 'magnet' ? small[small.length - 1] : small[0];
			if (!tile) continue;
			if (power === 'swap') return usePower(game, place, ...bestSwap(board))!.game;
			return usePower(game, place, tile)!.game;
		}
	}
	return move(game, bestDir(game))!.game;
}

export interface Played {
	game: Game;
	turns: number;
}

export function playOut(mode: ModeId, seed: number, onTurn?: (game: Game) => void, maxTurns = 20000): Played {
	let game = newGame(mode, seed);
	let turns = 0;
	while (!isOver(game) && turns < maxTurns) {
		game = botTurn(game);
		onTurn?.(game);
		turns++;
	}
	return { game, turns };
}

