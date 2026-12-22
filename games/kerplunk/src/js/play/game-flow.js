// The life of a game: start it, pause it, and go back to the title.
// Start: the guide of the mode first (once), then the game. Boosts are offered on the game over screen.

import { createModeGame, isColorMode } from '../rules/modes.js';
import { START_SPEEDS } from '../rules/rise/rise-levels.js';
import { BAG_SIZE } from '../rules/game.js';
import { TIMED_SECONDS } from '../rules/timed-mode.js';
import { randomSeed } from '../rules/random.js';
import { autoPlay, WARMUP_ROUNDS } from '../rules/colors/bot.js';
import { audio } from '../audio/sound-player.js';
import { store, labIsDefault } from '../app/storage.js';
import { $, hideModals, showModal, showBanner } from '../app/dom.js';
import { app, state, view, cancelDrag, cancelPower } from './session.js';
import { updateHud, updateWallet, showHudFor, showRiseButtons } from '../screens/hud.js';
import { updateBestLabels } from '../screens/title.js';
import { rollForGame } from '../looks/looks.js';
import { playOf } from './game-plays.js';
import { openTutorial, hasSeenGuide } from '../screens/tutorial/tutorial.js';

/** The Play button of a mode. */
export function startGame(mode) {
	if (!hasSeenGuide(mode)) {
		state.afterTutorial = () => startGame(mode);
		openTutorial(mode);
		return;
	}
	beginGame(mode, null);
}

/** Starts a puzzle, by its place in the list. */
export function startPuzzle(number) {
	state.puzzleNumber = number;
	startGame('puzzle');
}

/** Starts a game of this mode, with the boosts the player bought ({ warmup, power, ban }, or null). */
export function beginGame(mode, boosts) {
	hideModals();
	$('screen-title').hidden = true;
	$('banner').hidden = true;
	state.mode = mode;
	rollForGame(); // with Random in use, each new game gets a new look
	state.game = createGame(mode, boosts);
	resetRound();
	const warmedUp = Boolean(boosts?.warmup);
	showRound(mode, warmedUp);
	playOf(state.game).start(state.game);
}

/** A new game, with the boosts the player bought. */
function createGame(mode, boosts) {
	const game = createModeGame(mode, {
		puzzleNumber: state.puzzleNumber,
		startLevel: START_SPEEDS[store.settings.riseStart].level,
		lab: store.lab,
		seed: randomSeed(),
		bagSize: BAG_SIZE + store.perks.bag,
		banned: boosts?.ban ?? null,
	});
	if (boosts?.power) game.bag.push(boosts.power);
	if (boosts?.warmup) autoPlay(game, WARMUP_ROUNDS);
	return game;
}

/** Puts the session state back to the start of a round. */
function resetRound() {
	Object.assign(state, {
		freeGlints: state.game.glints,
		bankedGlints: state.game.glints,
		usedLab: isColorMode(state.mode) && !labIsDefault(),
		screen: 'playing',
		paused: false,
		busy: false,
		timeLeft: TIMED_SECONDS,
		lastTick: TIMED_SECONDS,
		shownScore: 0,
		drag: null,
		power: null,
		aiming: null,
	});
}

function showRound(mode, warmedUp) {
	app.dataset.screen = 'game';
	showHudFor(mode);
	showRiseButtons();
	view.setGame(state.game);
	view.hint = !store.hintDone && !warmedUp && playOf(state.game).hasTray;
	updateHud(0);
	updateWallet();
	audio.land(3);
	if (warmedUp) showBanner('Warm-up done!', 1200);
}

/** Back to playing after the game over screen: the player paid to keep going. */
export function continueGame() {
	hideModals();
	state.screen = 'playing';
	state.paused = false;
}

export function quitToTitle() {
	hideModals();
	$('banner').hidden = true;
	Object.assign(state, { screen: 'title', paused: false, game: null, power: null });
	view.power = null;
	view.game = null;
	view.effects.clear();
	$('rise-controls').hidden = true;
	view.resize();
	app.dataset.screen = 'title';
	updateBestLabels();
	updateWallet();
	$('screen-title').hidden = false;
}

export function pause() {
	if (state.screen !== 'playing' || state.paused) return;
	cancelDrag();
	cancelPower();
	state.paused = true;
	showModal('screen-pause');
}

export function resume() {
	state.paused = false;
	hideModals();
}
