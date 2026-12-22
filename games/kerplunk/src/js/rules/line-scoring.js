// Points and Glints for full lines. Lines and Rise both use it.
// Big clears pay the most: each extra line that one piece clears is worth more than the line before it.
// These are starting values: the owner tunes them after play-tests.

import { GLINT_ALL_CLEAR } from './scoring.js';

const LINE_POINTS = 100;
export const PLACED_BLOCK_POINTS = 10; // for each block of a placed piece, and each block a power-up clears

/** 1 line pays 100, 2 pay 300, 3 pay 600, 4 pay 1,000, and so on. */
export function pointsForLines(lineCount) {
	return (LINE_POINTS * lineCount * (lineCount + 1)) / 2;
}

/** The points of the lines are multiplied by the combo: x1 for the first clear, x2 for the next, up to the highest. */
export const HIGHEST_COMBO_MULTIPLIER = 8;
export const comboMultiplier = (combo) => Math.min(HIGHEST_COMBO_MULTIPLIER, Math.max(1, combo));

/** The number of lines - 1, and GLINT_ALL_CLEAR more for an empty board. */
export function glintsForLines(lineCount, boardIsEmpty) {
	return Math.max(0, lineCount - 1) + (boardIsEmpty ? GLINT_ALL_CLEAR : 0);
}
