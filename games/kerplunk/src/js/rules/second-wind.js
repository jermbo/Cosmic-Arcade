// The second wind: when the game is over, the player can pay once per game to clear a part of the
// board and keep going. Kersplat and Kerfloat clear the bottom rows of the stack, the rows farthest from the ceiling.

/** The filled cells in the lowest rows of the stack, counted from its lowest block. */
export function lowestCells(game, rowCount) {
	const filled = [...game.grid.keys()].filter((index) => game.grid[index]);
	const lowestRow = Math.max(...filled.map((index) => game.rowOf(index)));
	return filled.filter((index) => game.rowOf(index) > lowestRow - rowCount);
}
