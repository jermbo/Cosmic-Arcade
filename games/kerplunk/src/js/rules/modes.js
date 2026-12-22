// The three games of Kerplunk and their modes. One place knows which rules each mode plays by.
//
// The code uses the first names of the games, and the player sees the final ones:
//   colors  Kersplat   match colors (rules/colors/)
//   lines   Kerblam    fill rows and columns (rules/lines/)
//   rise    Kerfloat   steer floating pieces (rules/rise/)

import { ColorsGame } from './colors/colors-game.js';
import { LinesGame } from './lines/lines-game.js';
import { PuzzleGame } from './lines/puzzle-game.js';
import { PUZZLES } from './lines/puzzle-list.js';
import { RiseGame } from './rise/rise-game.js';

/** Every mode: its rules, its name, and the line under the name. Best scores are saved under these keys. */
export const MODES = {
	endless: { rules: 'colors', name: 'Endless', text: 'No clock. No rush.' },
	timed: { rules: 'colors', name: 'Timed', text: 'Beat the clock.', isTimed: true },
	lines: { rules: 'lines', name: 'Endless', text: 'Build your combo.' },
	linesTimed: { rules: 'lines', name: 'Timed', text: 'Beat the clock.', isTimed: true },
	puzzle: { rules: 'lines', name: 'Puzzle', text: 'Clear the whole board.', isPuzzle: true },
	rise: { rules: 'rise', name: 'Endless', text: 'It gets faster.' },
	riseTimed: { rules: 'rise', name: 'Timed', text: 'Beat the clock.', isTimed: true },
};

/** The modes of a game, in the order the player sees them. */
export const modesOf = (rules) => Object.keys(MODES).filter((mode) => MODES[mode].rules === rules);

export const rulesOf = (mode) => MODES[mode].rules;
export const isTimedMode = (mode) => Boolean(MODES[mode].isTimed);
export const isPuzzleMode = (mode) => Boolean(MODES[mode].isPuzzle);
/** True for the color-matching modes. Only these use the Lab, the warm-up and the ban. */
export const isColorMode = (mode) => rulesOf(mode) === 'colors';

/** A best score of 0 for each mode that has one. A puzzle has stars instead. */
export const noBests = () => Object.fromEntries(Object.keys(MODES).filter((mode) => !isPuzzleMode(mode)).map((mode) => [mode, 0]));

/** A new game of a mode. Each game takes the options it knows: puzzleNumber is for a puzzle, and startLevel for Kerfloat. */
export function createModeGame(mode, { puzzleNumber = 0, ...options }) {
	if (isPuzzleMode(mode)) return new PuzzleGame({ puzzle: PUZZLES[puzzleNumber], number: puzzleNumber });
	if (rulesOf(mode) === 'lines') return new LinesGame(options);
	if (rulesOf(mode) === 'rise') return new RiseGame(options);
	return new ColorsGame({ ...options, mode });
}
