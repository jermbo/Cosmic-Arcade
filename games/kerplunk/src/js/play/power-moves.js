// The parts of a power-up that Kersplat and Kerblam share: the Blast, and playing a power-up as a move.
// (The rules of each power-up are with its game, in rules/. Taps that pick and aim one are in input/power-touch.js.)

import { audio } from '../audio/sound-player.js';
import { state, view, vibrate, setPower } from './session.js';
import { resolveChain } from './turn.js';
import { checkEnd } from './game-end.js';

/** Runs a power-up move: the player waits while it plays, then the game checks for its end. */
export async function playPowerMove(game, play) {
	state.busy = true;
	await play();
	if (state.game !== game) return; // the player left the game while it played
	state.busy = false;
	checkEnd();
}

/** The Blast waits for the player to aim it. */
export const aimBlast = () => setPower({ kind: 'blast', stage: 'aim', color: null });

export async function fireBlast(x, y) {
	const game = state.game;
	if (!game.useBlast(x, y)) {
		audio.deny();
		return;
	}
	setPower(null);
	await playPowerMove(game, resolveChain);
}

/** A power-up changed the piece in this slot. */
export function showChangedPiece(slot) {
	setPower(null);
	view.pieceSpawned(slot);
	audio.powerUpEarned();
	vibrate(10);
}
