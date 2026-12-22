// The running game and the screen it is on. The files of the UI share it.

import type { Game } from './core/game.ts';
import { clearPlanetTileCache } from './core/planet-map.ts';
import { exampleGame } from './core/example.ts';
import { loadGame, stopSaving } from './core/save.ts';
import { newGame } from './core/state.ts';

clearPlanetTileCache();

/** `?debug` in the address opens an example game, and nothing is loaded or saved. */
export const debug = new URLSearchParams(window.location.search).has('debug');
if (debug) stopSaving();
const saved = debug ? null : loadGame();

export const session = {
	g: debug ? exampleGame() : (saved ?? newGame()),
	hadSave: !!saved,
	started: false,
	view: 'space' as 'space' | 'planet',
	/** The size of the screen in CSS pixels, and the pixel ratio of the canvas. */
	W: 0,
	H: 0,
	dpr: 1,
	/** Seconds since the page opened, for animation. */
	time: 0,
	/** The credits the HUD shows. They count up to the real number. */
	shownCredits: 0,
	/** A white flash over the screen, in seconds left. */
	flash: 0,
	/** A fake game that runs behind the title screen. */
	demo: null as Game | null,
};
session.shownCredits = session.g.credits;
