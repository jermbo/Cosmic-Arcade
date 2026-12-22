// Rise in the page: time moves the floating piece, the player steers it, and a piece that comes to rest
// clears the full rows. (The rules are in rules/rise/rise-game.js.)

import { audio } from '../audio/sound-player.js';
import { state, view, vibrate, waitFor, canAct } from './session.js';
import { announceReward, resolveChain } from './move.js';
import { checkEnd } from './game-end.js';
import { isTimedMode } from '../rules/modes.js';
import { RISE_TIME, timeForLines } from '../rules/timed-mode.js';
import { addTime } from '../screens/hud.js';

/** Called every frame. Lets the piece float on, and locks it when it has come to rest. */
export function runRise(seconds) {
	if (!canSteer()) return;
	if (state.game.float(seconds)) lockPiece();
}

const canSteer = () => canAct() && state.game.isSteered && Boolean(state.game.active);

/** What each control does. Each one returns true when it did something. */
const MOVES = {
	left: () => state.game.steer(-1),
	right: () => state.game.steer(1),
	turn: () => state.game.turnActive(),
};

/** A control: 'left', 'right', 'turn' or 'up'. */
export function steerPiece(control) {
	if (!canSteer()) return;
	if (control === 'up') {
		state.game.sendUp();
		view.effects.shake(3);
		lockPiece();
		return;
	}
	if (MOVES[control]()) audio.move();
}

/** The piece becomes part of the stack, the full rows clear, and the next piece comes in. */
async function lockPiece() {
	const game = state.game;
	state.busy = true;
	const levelBefore = game.level;
	view.landInPlace(game.lock());
	audio.land(4);
	vibrate(6);
	const { lines } = await resolveChain();
	if (state.game !== game) return; // the player left the game while it played
	const reward = game.finishTurn(lines);
	if (isTimedMode(state.mode)) addTime(timeForLines(lines, RISE_TIME));
	if (reward) announceReward(reward);
	if (game.level > levelBefore) showFaster(game);
	bringNextPiece();
}

function showFaster(game) {
	const spot = view.cellCenter((game.cols - 1) / 2, game.rows - 3);
	view.effects.sticker({ ...spot, text: `Speed ${game.level}`, sub: 'faster!' });
}

/** The next piece comes in at the bottom. With no room for it, the game ends. */
export function bringNextPiece() {
	state.game.spawn();
	view.pieceSpawned(0);
	state.busy = false;
	checkEnd();
}

/** A tap on a power-up of Rise. Each one acts at once. */
export async function useRisePower(kind) {
	const game = state.game;
	if (!canSteer()) return;
	const isUsed = { slow: () => game.useSlow(), swap: () => game.useSwap(), clear: () => game.useClear() }[kind]();
	if (!isUsed) return audio.deny();
	audio.powerUpEarned();
	vibrate(10);
	if (kind === 'swap') view.pieceSpawned(0);
	if (kind !== 'clear') return;
	state.busy = true;
	view.effects.shake(8);
	audio.blast();
	await resolveChain();
	await waitFor(() => view.settled);
	if (state.game !== game) return;
	state.busy = false;
}
