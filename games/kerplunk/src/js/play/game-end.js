// The end of a game: when it is over, the new best score, and when the game over screen shows.

import { isTimedMode } from '../rules/modes.js';
import { recordBest } from '../shop/wallet.js';
import { audio } from '../audio/sound-player.js';
import { store } from '../app/storage.js';
import { $, showBanner } from '../app/dom.js';
import { state, save, vibrate, cancelDrag, cancelPower } from './session.js';
import { PUZZLE_STAR_GLINTS } from '../shop/prices.js';
import { recordStars } from '../shop/puzzle-stars.js';
import { showPuzzleResult } from '../screens/puzzle-screens.js';
import { bestOf, bumpWallet } from '../screens/hud.js';
import { showGameOver } from '../screens/game-over-screen.js';

const OVER_DELAY_MS = 1300; // the banner shows this long before the game over screen
const BEST_SOUND_DELAY_MS = 900;

/** Ends the game if the clock ran out (Timed) or no piece fits. It waits while a move plays. */
export function checkEnd() {
	if (state.screen !== 'playing' || state.busy) return;
	if (isTimedMode(state.mode) && state.timeLeft <= 0) endGame('time');
	else if (state.game.stuck) state.game.isPuzzle ? endPuzzle(state.game) : endGame('stuck');
}

/** reason is 'time' or 'stuck'. */
function endGame(reason) {
	cancelDrag();
	cancelPower();
	state.screen = 'ending';
	const game = state.game;
	const isBest = game.score > bestOf(state.mode);
	if (isBest) saveBest(game.score);
	showBanner(reason === 'time' ? 'Time!' : 'No room!', 0);
	audio.gameOver();
	vibrate([30, 60, 30]);
	setTimeout(() => showOverScreen(game, reason, isBest), OVER_DELAY_MS);
}

function showOverScreen(game, reason, isBest) {
	if (state.game !== game) return; // the player already started a new game
	$('banner').hidden = true;
	state.screen = 'over';
	showGameOver({ game, reason, isBest });
	if (isBest && game.score > 0) setTimeout(() => audio.best(), BEST_SOUND_DELAY_MS);
}

/** A puzzle has no score to beat: it pays Plunks for new stars, and shows its own result. */
function endPuzzle(game) {
	cancelDrag();
	state.screen = 'ending';
	const { stars, newStars } = recordStars(store.puzzleStars, game.number, game.stars);
	const glints = newStars * PUZZLE_STAR_GLINTS;
	store.puzzleStars = stars;
	store.glints += glints;
	save();
	if (glints) bumpWallet();
	showBanner(game.isSolved ? 'Solved!' : 'No room!', 0);
	if (game.isSolved) audio.allClear();
	else audio.gameOver();
	vibrate([20, 40, 20]);
	setTimeout(() => {
		if (state.game !== game) return; // the player already left
		$('banner').hidden = true;
		state.screen = 'over';
		showPuzzleResult({ game, glints });
	}, OVER_DELAY_MS);
}

function saveBest(score) {
	store.best = recordBest(store, state.mode, score).best;
	save();
}
