// A turn of Kerblam in the page: the piece lands where the player let go, the full lines clear, and the reward is paid.
// Its power-ups that change a tray piece are here too: the Turn and the Single.

import { audio } from '../audio/sound-player.js';
import { state, view, vibrate, setPower } from './session.js';
import { landPiece, resolveChain, refillTray, finishTrayTurn, finishKeepGoing, announceReward } from './turn.js';
import { aimBlast, showChangedPiece } from './power-moves.js';
import { checkEnd } from './game-end.js';
import { isTimedMode } from '../rules/modes.js';
import { LINES_TIME, timeForLines } from '../rules/timed-mode.js';
import { addTime } from '../screens/hud.js';

/** What the page asks of a game (see game-plays.js). */
export const linesPlay = {
	hasTray: true,
	start: () => {},
	placePiece,
	tapPiece: turnSlot,
	usePower: (kind) => (kind === 'blast' ? aimBlast() : setPower({ kind, stage: 'piece', color: null })),
	usePowerOnSlot,
	goOn: finishKeepGoing,
};

/** Puts a tray piece at column `col`, row `row`. left and top (in cells) are where the piece was let go. */
async function placePiece({ slot, col, row, left = col, top = row }) {
	const game = state.game;
	const placed = game.placeAt(slot, col, row);
	if (!placed) return;
	await landPiece(placed, left, top);
	if (state.game !== game) return; // the player left the game while it played

	const { lines } = await resolveChain();
	if (state.game !== game) return;
	const reward = game.finishTurn(lines);
	if (isTimedMode(state.mode)) addTime(timeForLines(lines, LINES_TIME));
	refillTray(game);
	if (reward) announceReward(reward);
	finishTrayTurn(game);
}

/** The player tapped a tray piece while a Turn or a Single waits for one. */
function usePowerOnSlot(kind, slot) {
	const game = state.game;
	const isUsed = kind === 'turn' ? game.useTurn(slot) : game.useSingle(slot);
	if (!isUsed) return audio.deny();
	showChangedPiece(slot);
	checkEnd();
}

/** A tap on a piece that a Turn was spent on turns it once more. */
function turnSlot(slot) {
	if (!state.game.turnPiece(slot)) return;
	view.pieceSpawned(slot);
	audio.move();
	vibrate(4);
}
