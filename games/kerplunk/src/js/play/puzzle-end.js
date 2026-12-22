// The end of a puzzle. It has no score to beat: it pays Plunks for new stars, and shows its own result.

import { audio } from '../audio/sound-player.js';
import { store } from '../app/storage.js';
import { $, showBanner } from '../app/dom.js';
import { state, save, vibrate, cancelDrag } from './session.js';
import { PUZZLE_STAR_GLINTS } from '../shop/prices.js';
import { recordStars } from '../shop/puzzle-stars.js';
import { showPuzzleResult } from '../screens/puzzle-screens.js';
import { bumpWallet } from '../screens/hud.js';

/** delayMs is how long the banner shows before the result. */
export function endPuzzle(game, delayMs) {
	cancelDrag();
	state.screen = 'ending';
	const glints = payForStars(game);
	showBanner(game.isSolved ? 'Solved!' : 'No room!', 0);
	if (game.isSolved) audio.allClear();
	else audio.gameOver();
	vibrate([20, 40, 20]);
	setTimeout(() => showResult(game, glints), delayMs);
}

/** Saves the stars, and pays for the new ones. Returns the Plunks. */
function payForStars(game) {
	const { stars, newStars } = recordStars(store.puzzleStars, game.number, game.stars);
	const glints = newStars * PUZZLE_STAR_GLINTS;
	store.puzzleStars = stars;
	store.glints += glints;
	save();
	if (glints) bumpWallet();
	return glints;
}

function showResult(game, glints) {
	if (state.game !== game) return; // the player already left
	$('banner').hidden = true;
	state.screen = 'over';
	showPuzzleResult({ game, glints });
}
