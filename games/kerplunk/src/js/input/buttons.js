// Connects each button of the page to what it does. A button names its job in its data-action
// attribute (for example <button data-action="play-timed">), and this list finds the function.

import { audio } from '../audio/sound-player.js';
import { $, hideModals, showModal } from '../app/dom.js';
import { app, state } from '../play/session.js';
import { startGame, startPuzzle, beginGame, quitToTitle, pause, resume } from '../play/game-flow.js';
import { openBoosts, toggleWarmup, togglePower, openBanPicker, clearBan, canPayBoosts, pickedBoosts, payBoosts } from '../screens/boosts-screen.js';
import { openGameModes, closeGameModes, modeOfOpenGame } from '../screens/mode-menu.js';
import { openPuzzleList } from '../screens/puzzle-screens.js';
import { openShop } from '../screens/shop/shop-screen.js';
import { rerollTray, rerollFromOver, extendTime, secondWind } from '../play/second-chances.js';
import { openSettings, closeSettings, resetLab, resetBest } from '../screens/settings-screen.js';
import { openTutorial, tutorialStep, closeTutorial } from '../screens/tutorial/tutorial.js';
import { dismissIosHint } from '../app/install.js';

const ACTIONS = {
	// The title screen
	'open-game': (button) => openGameModes(button.dataset.rules),
	'menu-back': closeGameModes,
	play: (button) => startGame(button.dataset.mode),
	'open-puzzles': openPuzzleList,
	'puzzles-back': closePuzzleList,
	'play-puzzle': (button) => startPuzzle(Number(button.dataset.number)),
	shop: openShop,
	'shop-back': () => hideModals(),
	settings: () => openSettings(),
	tutorial: () => openTutorial((state.screen === 'title' && modeOfOpenGame()) || state.mode),
	'dismiss-ios': dismissIosHint,

	// The boosts screen, opened from the game over screen
	'open-boosts': openBoosts,
	'boosts-back': () => showModal('screen-over'),
	'start-warmup': toggleWarmup,
	'start-power': (button) => togglePower(button.dataset.kind),
	'start-ban': openBanPicker,
	'ban-none': clearBan,
	'start-go': startWithBoosts,

	// During a game, the pause screen and the game over screen
	reroll: rerollTray,
	'reroll-over': rerollFromOver,
	'extend-time': extendTime,
	'second-wind': secondWind,
	resume,
	restart: () => startGame(state.mode),
	quit: quitToTitle,

	// The settings and the tutorial
	'close-settings': () => closeSettings(),
	'lab-reset': resetLab,
	'reset-best': resetBest,
	'tutorial-next': () => tutorialStep(1),
	'tutorial-skip': () => closeTutorial(),
};

/** The list opens from the title, and from the result of a puzzle. Back always goes to the title. */
function closePuzzleList() {
	if (state.screen === 'title') hideModals();
	else quitToTitle();
}

function startWithBoosts() {
	if (!canPayBoosts()) return audio.deny();
	const boosts = pickedBoosts();
	payBoosts();
	beginGame(state.mode, boosts);
}

app.addEventListener('click', (event) => {
	const button = event.target.closest('[data-action]');
	if (!button || !ACTIONS[button.dataset.action]) return;
	audio.ui();
	ACTIONS[button.dataset.action](button);
});

$('pause-button').addEventListener('click', () => {
	audio.ui();
	pause();
});
