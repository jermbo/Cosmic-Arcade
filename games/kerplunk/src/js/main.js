// Kerplunk starts here. This file sets up the page and runs the loop that draws the game.
// The loop draws only while something moves, so a still board lets the phone rest.
//
// The folders of js/:
//   rules/    the game rules, with no page code (they also run in Node for the tests)
//   play/     a game running in the page: the session, a turn, power-ups, the end of a game
//   view/     drawing the game on the canvas
//   screens/  the HTML screens: title, HUD, boosts, shop, settings, tutorial, game over
//   input/    touch, mouse, keyboard, buttons and cheats
//   audio/    every sound, made in the browser
//   feel/     the numbers behind the motion and the sound, and the styles the shop sells
//   looks/    the themes
//   shop/     prices and the wallet rules
//   app/      page plumbing: storage, install, updates, the version
//   labs/     the secret lab pages (not part of the game)

import { audio } from './audio/sound-player.js';
import { LOW_TIME_SECONDS, LOUD_TICK_SECONDS } from './rules/timed-mode.js';
import { isTimedMode } from './rules/modes.js';
import { setShapes } from './rules/shapes/shape-list.js';
import { initLooks } from './looks/looks.js';
import { loadCustomShapes } from './app/storage.js';
import { state, view, save, runWaiters, hasWaiters, setFrameRequester } from './play/session.js';
import { updateHud, updateWallet, isCountingScore } from './screens/hud.js';
import { checkEnd } from './play/game-end.js';
import { pause } from './play/game-flow.js';
import { runRise, framesUntilFloat } from './play/rise-play.js';
import { initTitle, buildLogo, updateBestLabels } from './screens/title.js';
import { initSettings } from './screens/settings-screen.js';
import { checkForUpdate } from './app/updates.js';
import { runPointerMoves } from './input/pointer.js';
// These files set up their own event listeners when they load.
import './input/buttons.js';
import './input/keyboard.js';
import './input/rise-controls.js';
import './app/install.js';
import './input/cheats.js';
import { onLife, frameLoop, isIdle, batterySaver, perfNote } from '../kit/app-life/index.js';

const MAX_FRAME_SECONDS = 0.05; // a slow frame never moves things more than this
const SLOW_FPS = 20; // a glow, a blink or the clock looks the same at 20 frames a second
const MAX_CLOCK_STEP = 1; // seconds: the clock never jumps more than this in one frame

useCustomShapes();
unlockAudioOnFirstTouch();
stopBrowserZoom();
pauseWhenHidden();
start();

/** Shapes saved from the secret shape lab replace the built-in list. */
function useCustomShapes() {
	const customShapes = loadCustomShapes();
	if (customShapes && setShapes(customShapes)) console.info('Kerplunk: playing with the custom shapes from the shape lab.');
}

/** Phones block sound until the first tap, so every tap and key tries to wake it. */
function unlockAudioOnFirstTouch() {
	for (const type of ['pointerdown', 'touchend', 'keydown']) document.addEventListener(type, () => audio.unlock(), { capture: true, passive: true });
}

/** Stops the iOS pinch zoom and double-tap zoom. */
function stopBrowserZoom() {
	document.addEventListener('gesturestart', (event) => event.preventDefault());
	document.addEventListener('dblclick', (event) => event.preventDefault(), { passive: false });
}

/** The game pauses, and the sound stops, when the player leaves the page. */
function pauseWhenHidden() {
	onLife((asleep) => {
		if (asleep) {
			pause();
			audio.suspend();
			return;
		}
		audio.resume();
		checkForUpdate();
	});
	window.addEventListener('blur', pause);
}

function start() {
	window.addEventListener('resize', resizeView);
	if (window.visualViewport) window.visualViewport.addEventListener('resize', resizeView);
	initTitle();
	initSettings();
	updateWallet();
	audio.startMusic();
	view.resize();
	initLooks();
	buildLogo();
	updateBestLabels();
	save();
	const loop = frameLoop(frame);
	setFrameRequester(loop.wake);
	// A web font that comes late changes the stickers: draw again.
	if (document.fonts) document.fonts.ready.then(loop.wake);
}

function resizeView() {
	view.resize();
	view.draw();
}

// ---- the main loop ----

/** Draws one frame, and returns how many frames a second the game wants next (see frameLoop). */
function frame(seconds, now) {
	const dt = Math.min(MAX_FRAME_SECONDS, seconds);
	let resolved = 0;
	runPointerMoves();
	runClock(now);
	if (!state.paused) {
		runRise(seconds);
		view.update(dt);
		resolved = runWaiters();
	}
	updateHud(dt);
	view.draw();
	return framesWanted(resolved);
}

/**
 * Every frame while something moves; a slow loop for the clock and the gentle pulses;
 * none at all on a still board. A touch or a key wakes the loop again.
 */
function framesWanted(resolvedWaiters) {
	const [fps, why] = whyFrames(resolvedWaiters);
	perfNote(why); // shows on the ?perf meter
	return fps;
}

/** How many frames a second the game wants, and a short reason. */
function whyFrames(resolvedWaiters) {
	// First, because a pause can come in the middle of a move. The move waits, and so does the loop.
	if (state.paused) return [0, ''];
	// A move that just went on may start new motion before the next frame.
	if (resolvedWaiters || hasWaiters()) return [Infinity, 'move'];
	if (state.busy) return [Infinity, 'busy'];
	const motion = view.motion;
	if (motion) return [Infinity, motion];
	if (isCountingScore()) return [Infinity, 'score'];
	const floatFps = framesUntilFloat();
	if (floatFps) return [isClockRunning() ? Math.max(SLOW_FPS, floatFps) : floatFps, 'float'];
	if (isClockRunning()) return [SLOW_FPS, 'clock'];
	// The glows and blinks only matter while the board is in play, not behind the score screen.
	if (state.screen === 'playing' && view.hasAmbient && !isIdle() && !batterySaver()) return [SLOW_FPS, 'glow'];
	return [0, ''];
}

function isClockRunning() {
	return state.screen === 'playing' && isTimedMode(state.mode) && state.timeLeft > 0 && !state.paused;
}

let clockCountedAt = 0; // when the clock last counted down, or 0 while it is stopped

/**
 * Timed: the clock runs down, ticks near the end, and ends the game at 0.
 * It counts the real time between frames, so a late frame never slows the clock.
 */
function runClock(now) {
	if (!isClockRunning()) {
		clockCountedAt = 0;
		return;
	}
	const seconds = clockCountedAt ? Math.min(MAX_CLOCK_STEP, (now - clockCountedAt) / 1000) : 0;
	clockCountedAt = now;
	state.timeLeft -= seconds;
	const wholeSeconds = Math.ceil(state.timeLeft);
	if (wholeSeconds < state.lastTick && wholeSeconds <= LOW_TIME_SECONDS && wholeSeconds >= 0) audio.tick(wholeSeconds <= LOUD_TICK_SECONDS);
	state.lastTick = wholeSeconds;
	if (state.timeLeft > 0) return;
	state.timeLeft = 0;
	checkEnd();
}
