/** Boards that are nearly at the good part, for the secret lab. No waiting for the first 2048. */
import { newGame } from './game.ts';
import { POWERS } from './tuning.ts';
import type { Board, Game, ModeId } from './types.ts';

/** Fills a board with big tiles in a snake, so a few good moves chain up. */
function stacked(board: Board, values: number[], firstId: number): Board {
	const tiles = values.map((value, i) => {
		const row = board.rows - 1 - Math.floor(i / board.cols);
		const along = i % board.cols;
		const col = (board.rows - 1 - row) % 2 ? board.cols - 1 - along : along;
		return { id: firstId + i, row, col, value, wild: false, ice: 0 };
	});
	return { ...board, tiles };
}

export function headStart(mode: ModeId): Game {
	const game = newGame(mode);
	const values = mode === 'grow' ? [16, 8, 4, 4] : mode === 'twins' ? [256, 128, 64, 32, 16, 8, 4] : [1024, 512, 256, 128, 64, 32, 16, 8, 4, 2];
	const boards = game.boards.map((b, i) => stacked(b, values, game.nextId + i * values.length));
	return {
		...game,
		boards,
		nextId: game.nextId + boards.length * values.length,
		top: Math.max(...values),
		frost: game.frost && { in: 3 },
		powers: game.powers && { ...game.powers, hand: [...POWERS.bag] },
	};
}
