// The view of each game, by the key of its rules (see rules/modes.js).

import { colorsView } from './colors-view.js';
import { linesView } from './lines-view.js';
import { riseView } from './rise-view.js';

const GAME_VIEWS = { colors: colorsView, lines: linesView, rise: riseView };

/** With no game, the canvas is laid out as for Kersplat. */
export const viewOf = (game) => GAME_VIEWS[game?.rules ?? 'colors'];
