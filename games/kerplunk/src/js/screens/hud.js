// What the player sees while playing: score, best, clock, and the Plunks wallet.

import { TIMED_SECONDS, LOW_TIME_SECONDS } from '../rules/timed-mode.js';
import { REROLL_COST } from '../shop/prices.js';
import { canAfford, bestScore } from '../shop/wallet.js';
import { store } from '../app/storage.js';
import { $, bump, replayAnimation } from '../app/dom.js';
import { isTimedMode, isPuzzleMode, rulesOf } from '../rules/modes.js';
import { comboMultiplier } from '../rules/line-scoring.js';
import { state, view, save } from '../play/session.js';
import { puzzleGoal } from './puzzle-screens.js';

const SCORE_COUNT_SPEED = 9; // the shown score closes this much of the gap each second

/** Seconds as "m:ss". */
function formatTime(seconds) {
	const whole = Math.max(0, Math.ceil(seconds));
	return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
}

/** The best score saved for a mode. */
export const bestOf = (mode) => bestScore(store, mode);

const walletViews = [];

/** A screen that shows the wallet asks to be redrawn each time the wallet changes. */
export function onWalletUpdate(redraw) {
	walletViews.push(redraw);
}

/** Shows the wallet on the HUD and title, and the cost of the reroll button. */
export function updateWallet() {
	const amount = store.glints.toLocaleString();
	$('glints').textContent = amount;
	$('wallet-title').hidden = !store.glints; // a new player does not know Plunks yet
	$('wallet-title').querySelector('.wallet__n').textContent = amount;
	const game = state.game;
	const cost = game ? game.rerollCost : REROLL_COST;
	$('reroll-cost').textContent = `✦${cost}`;
	$('reroll').setAttribute('aria-disabled', String(!game || !canAfford(store.glints, cost)));
	for (const redraw of walletViews) redraw();
}

/** Shows the wallet, and makes the Plunks on the HUD pop to show that they changed. */
export function bumpWallet() {
	updateWallet();
	bump($('hud-glints'));
}

/** Moves Plunks the player just earned into the wallet. */
export function bankGlints() {
	const game = state.game;
	if (!game || game.glints <= state.bankedGlints) return;
	store.glints += game.glints - state.bankedGlints;
	state.bankedGlints = game.glints;
	save();
	bumpWallet();
}

/** Timed: adds seconds to the clock, and shows a "+Ns" sticker on it. */
export function addTime(seconds) {
	if (seconds <= 0) return;
	state.timeLeft += seconds;
	const sticker = $('time-plus');
	sticker.textContent = `+${seconds}s`;
	sticker.hidden = false;
	replayAnimation(sticker, 'is-shown');
}

/** True while the score on the screen still counts up to the real one. */
export function isCountingScore() {
	return Boolean(state.game) && state.shownScore !== state.game.score;
}

/** The box that only one game has. */
const GAME_BOXES = {
	lines: { id: 'combo-box', show: showCombo },
	rise: { id: 'level-box', show: showLevel },
};

/** Shows the parts of the HUD that a mode has, for a new game. */
export function showHudFor(mode) {
	const isPuzzle = isPuzzleMode(mode);
	$('time-box').hidden = !isTimedMode(mode);
	for (const [rules, { id }] of Object.entries(GAME_BOXES)) $(id).hidden = rulesOf(mode) !== rules;
	$('best-label').textContent = isPuzzle ? '3 stars' : 'Best';
	$('reroll').hidden = isPuzzle;
	$('retry').hidden = !isPuzzle;
	$('lab-chip').hidden = !state.usedLab;
	$('score').textContent = '0';
}

/** Called every frame: the score counts up, and the clock runs. The page changes only when a value does. */
export function updateHud(dt) {
	const game = state.game;
	if (!game) return;
	countScoreUp(game.score, dt);
	const best = isPuzzleMode(state.mode) ? puzzleGoal() : Math.max(bestOf(state.mode), game.score);
	setText('best', best.toLocaleString());
	GAME_BOXES[rulesOf(state.mode)]?.show(game);
	if (isTimedMode(state.mode)) showClock();
}

function countScoreUp(target, dt) {
	if (state.shownScore === target) return;
	const step = Math.max(1, Math.ceil((target - state.shownScore) * Math.min(1, dt * SCORE_COUNT_SPEED)));
	state.shownScore = Math.min(target, state.shownScore + step);
	$('score').textContent = state.shownScore.toLocaleString();
}

/** The buttons of Rise show only in Rise, and the player can turn them off. They take room from the canvas. */
export function showRiseButtons() {
	$('rise-controls').hidden = state.game?.rules !== 'rise' || !store.settings.riseButtons;
	view.resize();
}

let shownCombo = '';

/** The combo box of Lines: the multiplier, and a dot for each piece the player can still place with no clear. */
function showCombo({ combo, comboTries }) {
	const shown = `${combo}|${comboTries}`;
	if (shown === shownCombo) return;
	const grew = combo > Number(shownCombo.split('|')[0]);
	shownCombo = shown;
	$('combo-box').classList.toggle('is-on', combo > 0);
	$('combo-count').textContent = combo ? `×${comboMultiplier(combo)}` : '–';
	[...$('combo-tries').children].forEach((dot, i) => dot.classList.toggle('is-on', combo > 0 && i < comboTries));
	if (grew) bump($('combo-count'));
}

/** The level box of Rise, and how many rows the next level needs. */
function showLevel({ level, rowsToNextLevel }) {
	setText('level-count', String(level));
	setText('level-note', rowsToNextLevel ? `${rowsToNextLevel} ${rowsToNextLevel === 1 ? 'row' : 'rows'} to go` : 'Top speed');
}

let shownFill = -1;

function showClock() {
	setText('time', formatTime(state.timeLeft));
	// The bar fills to TIMED_SECONDS at most; the number shows the real time.
	const fill = Math.round(Math.min(1, Math.max(0, state.timeLeft / TIMED_SECONDS)) * 1000) / 1000;
	if (fill !== shownFill) {
		shownFill = fill;
		$('time-fill').style.transform = `scaleX(${fill})`;
	}
	// Only a running clock bumps: an endless bump behind the title or score screen is wasted work.
	const isLow = state.screen === 'playing' && state.timeLeft > 0 && state.timeLeft <= LOW_TIME_SECONDS;
	$('time-box').classList.toggle('is-low', isLow);
}

/** Sets an element's text only when it changed: the same text still makes the page do work. */
function setText(id, text) {
	const element = $(id);
	if (element.textContent !== text) element.textContent = text;
}
