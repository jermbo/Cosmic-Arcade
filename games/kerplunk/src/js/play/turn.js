// The parts of a turn that every game shares: the piece lands, the clears play, and the reward is shown.
// Each step waits for the view to finish its animation before the next one starts.
// How a whole turn goes is in the file of each game: colors-play.js, lines-play.js and rise-play.js.

import { audio } from '../audio/sound-player.js';
import { store } from '../app/storage.js';
import { POWER_NAMES } from '../view/power-icons.js';
import { $, bump, showBanner } from '../app/dom.js';
import { state, view, save, vibrate, waitFor } from './session.js';
import { bankGlints } from '../screens/hud.js';
import { checkEnd } from './game-end.js';
import { makeJuice } from './juice.js';

// The sounds, shakes and stickers of a move. It also plays the landing thud and the Remix show.
const juice = makeJuice({ view, vibrate, onScore: () => bump($('score')), banner: showBanner });

/** A piece from the tray rises to its place, from where the player let go (left, top in cells). */
export async function landPiece(placed, left, top) {
	state.busy = true;
	finishDragHint();
	vibrate(8);
	view.dropIn(placed, left, top);
	await waitFor(() => view.settled);
}

/** The first drop ends the drag hint for good. */
function finishDragHint() {
	if (!view.hint) return;
	view.hint = false;
	store.hintDone = true;
	save();
}

/**
 * Clears until the board is still. Returns how many steps it took, the biggest group (Kersplat),
 * and the full lines that cleared (Kerblam and Kerfloat).
 */
export async function resolveChain() {
	const game = state.game;
	let length = 0;
	let biggest = 0;
	let lines = 0;
	for (let chain = 1; ; chain++) {
		const step = game.resolveStep(chain);
		if (!step) break;
		length = chain;
		biggest = Math.max(biggest, step.biggest ?? 0);
		lines += step.lines ?? 0;
		juice.step(step);
		bankGlints();
		await waitFor(() => view.dying.length === 0);
		view.holdFalls = false;
		await waitFor(() => view.settled);
		if (state.game !== game) break;
	}
	return { length, biggest, lines };
}

/** An empty tray fills up again, and the new pieces pop in. */
export function refillTray(game) {
	for (const slot of game.refillTray()) view.pieceSpawned(slot);
}

/** Every piece in the tray pops in. */
export function popTray(game) {
	game.pieces.forEach((piece, slot) => piece && view.pieceSpawned(slot));
}

/** The player paid to keep going, and the cleared blocks are gone. The tray may have new pieces. */
export function finishKeepGoing(game) {
	popTray(game);
	state.busy = false;
	checkEnd();
}

/** The player may move again, unless this was the end. */
export function finishTrayTurn(game) {
	moveKeyCursorOffEmptySlot(game);
	state.busy = false;
	checkEnd();
}

/** The keyboard selection moves off a slot that is now empty. */
function moveKeyCursorOffEmptySlot(game) {
	if (view.keyCursor && !game.pieces[view.keyCursor.slot]) view.keyCursor.slot = Math.max(0, game.pieces.findIndex(Boolean));
}

/** A sticker for an earned power-up, or for one lost to a full bag. It shows over the bar, or over the well when the bar is beside it. */
export function announceReward(reward) {
	const { bar, game } = view;
	const spot = bar.isColumn ? view.cellCenter((game.cols - 1) / 2, game.rows * 0.6) : { x: bar.x + bar.w / 2, y: bar.y - view.cell * 0.4 };
	if (reward.lost) {
		view.effects.sticker({ ...spot, text: 'Bag full', sub: 'power-up lost', fill: '#FF6B6B' });
		audio.deny();
		return;
	}
	view.effects.sticker({ ...spot, text: `${POWER_NAMES[reward.kind]}!`, sub: 'earned', big: true });
	audio.powerUpEarned();
	vibrate([15, 30, 15]);
}
