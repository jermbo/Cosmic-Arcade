// The rows of the well in Kerfloat: which are full, which are fullest, and how the gap closes after a clear.

/** The cell indexes of row y. */
export function rowCells(game, y) {
	return Array.from({ length: game.cols }, (_, x) => game.index(x, y));
}

const allRows = (game) => [...Array(game.rows).keys()];
const blocksIn = (game, y) => rowCells(game, y).filter((index) => game.grid[index]).length;

export function fullRows(game) {
	return allRows(game).filter((y) => blocksIn(game, y) === game.cols);
}

/** The rows with the most blocks, at most `count` of them. On a tie, the lower row goes first. Empty rows never count. */
export function fullestRows(game, count) {
	const filled = allRows(game).filter((y) => blocksIn(game, y) > 0);
	return filled.sort((a, b) => blocksIn(game, b) - blocksIn(game, a) || b - a).slice(0, count);
}

/** The rows below each cleared row move up as they are. Blocks keep their gaps. Returns the moves. */
export function closeRows(game, clearedRows) {
	const moves = [];
	const rowsLeft = allRows(game).filter((y) => !clearedRows.includes(y));
	for (const [toY, fromY] of rowsLeft.entries()) {
		if (toY !== fromY) moves.push(...moveRow(game, fromY, toY));
	}
	return moves;
}

function moveRow(game, fromY, toY) {
	const moves = [];
	for (let x = 0; x < game.cols; x++) {
		const block = game.get(x, fromY);
		game.grid[game.index(x, toY)] = block;
		game.grid[game.index(x, fromY)] = null;
		if (block) moves.push({ block, x, fromY, toY });
	}
	return moves;
}
