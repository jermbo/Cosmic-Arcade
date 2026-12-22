// The four modes of the game. One place knows which rules each mode plays by.

import { Game } from './game.js';
import { LinesGame } from './lines/lines-game.js';
import { RiseGame } from './rise/rise-game.js';

export const MODE_IDS = ['endless', 'timed', 'lines', 'rise'];

/** The modes that play by the color-matching rules. Only these use the Lab, the warm-up and the ban. */
const COLOR_MODES = ['endless', 'timed'];

export const isColorMode = (mode) => COLOR_MODES.includes(mode);

/** A best score of 0 for each mode. */
export const noBests = () => Object.fromEntries(MODE_IDS.map((mode) => [mode, 0]));

/** A new game of a mode. The options are the ones of Game. */
export function createModeGame(mode, options) {
	if (mode === 'lines') return new LinesGame(options);
	if (mode === 'rise') return new RiseGame(options);
	return new Game({ ...options, mode });
}
