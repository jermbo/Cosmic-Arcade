// How each game plays in the page. The rest of the page asks playOf(state.game), so it needs no checks for the game.
//
// Each one has:
//   hasTray                            true when the player drags pieces from a tray
//   start(game)                        a new game is on the screen
//   goOn(game)                         the player paid to keep going, and the cleared blocks are gone
//   usePower(kind)                     a tap on a power-up in the bag
// A game with a tray also has:
//   placePiece({ slot, col, row?, left?, top? })
//   tapPiece(slot)                     a tap on a piece, with no drag
//   usePowerOnSlot(kind, slot)         a tap on a piece while a power-up waits for one

import { colorsPlay } from './colors-play.js';
import { linesPlay } from './lines-play.js';
import { risePlay } from './rise-play.js';

const GAME_PLAYS = { colors: colorsPlay, lines: linesPlay, rise: risePlay };

export const playOf = (game) => GAME_PLAYS[game.rules];
