// One turn of Lines in the page: the piece lands where the player let go, the full lines clear, and the reward is paid.

import { audio } from '../audio/sound-player.js';
import { state, view, vibrate, waitFor, setPower } from './session.js';
import { announceReward, finishDragHint, moveKeyCursorOffEmptySlot, resolveChain } from './move.js';
import { checkEnd } from './game-end.js';
import { isTimedMode } from '../rules/modes.js';
import { LINES_TIME, timeForLines } from '../rules/timed-mode.js';
import { addTime } from '../screens/hud.js';

/** Puts a tray piece at cell (x, y). left and top (in cells) are where the piece was let go. */
export async function placePiece({ slot, x, y, left = x, top = y }) {
	const game = state.game;
	const placed = game.placeAt(slot, x, y);
	if (!placed) return;
	state.busy = true;
	finishDragHint();
	vibrate(8);
	view.dropIn(placed, left, top);
	await waitFor(() => view.settled);
	if (state.game !== game) return; // the player left the game while it played

	const { lines } = await resolveChain();
	if (state.game !== game) return;
	const reward = game.finishTurn(lines);
	if (isTimedMode(state.mode)) addTime(timeForLines(lines, LINES_TIME));
	for (const spawned of game.refillTray()) view.pieceSpawned(spawned);
	if (reward) announceReward(reward);
	moveKeyCursorOffEmptySlot(game);
	state.busy = false;
	checkEnd();
}

/** The player tapped a tray piece while a Turn or a Single waits for one. */
export function usePowerOnSlot(kind, slot) {
	const game = state.game;
	const isUsed = kind === 'turn' ? game.useTurn(slot) : game.useSingle(slot);
	if (!isUsed) return audio.deny();
	setPower(null);
	view.pieceSpawned(slot);
	audio.powerUpEarned();
	vibrate(10);
	checkEnd();
}

/** A tap on a piece that a Turn was spent on turns it once more. */
export function turnSlot(slot) {
	if (!state.game.turnPiece(slot)) return;
	view.pieceSpawned(slot);
	audio.move();
	vibrate(4);
}
