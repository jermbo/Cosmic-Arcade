// A turn of Kersplat in the page: the piece drops, the chain clears, and the reward is paid.
// Its power-ups are here too: the Prism, the Remix, and the ones that act by themselves in Timed.

import { audio } from '../audio/sound-player.js';
import { POWER_NAMES } from '../view/power-icons.js';
import { state, view, vibrate, waitFor, setPower } from './session.js';
import { addTime } from '../screens/hud.js';
import { timeForTurn } from '../rules/timed-mode.js';
import { landPiece, resolveChain, refillTray, popTray, finishTrayTurn, finishKeepGoing, announceReward } from './turn.js';
import { playPowerMove, aimBlast, showChangedPiece } from './power-moves.js';
import { checkEnd } from './game-end.js';

const DROP_START_BELOW_WELL = 0.4; // rows below the well where a piece starts when it is dropped without a drag

/** What the page asks of a game (see game-plays.js). */
export const colorsPlay = {
	hasTray: true,
	start(game) {
		if (game.autoPowers && game.bag.length) actStartPowers(game);
	},
	placePiece: dropPiece,
	tapPiece: () => {},
	usePower: (kind) => POWER_STARTS[kind](),
	usePowerOnSlot: paintSlot,
	goOn: finishKeepGoing,
};

const POWER_STARTS = {
	prism: () => setPower({ kind: 'prism', stage: 'color', color: null }),
	blast: aimBlast,
	remix: useRemix,
};

/** Drops the piece of a tray slot into column `col`. left and top (in cells) are where the piece was let go, so it rises from there. */
export async function dropPiece({ slot, col, left = col, top = state.game.rows + DROP_START_BELOW_WELL }) {
	const game = state.game;
	// The piece rises as one rigid shape. Only after it lands do loose blocks rise to close gaps.
	const placed = game.placeRigid(slot, col);
	if (!placed) return;
	await landPiece(placed, left, top);
	if (game.settle().length) await waitFor(() => view.settled);
	if (state.game !== game) return; // the player left the game while it played

	const { length, biggest } = await resolveChain();
	if (state.game !== game) return;
	const reward = game.awardChain(length, biggest);
	refillTray(game);
	if (game.autoPowers) await payTimedReward(reward, timeForTurn(length, biggest));
	else if (reward) announceReward(reward);
	if (state.game === game) finishTrayTurn(game);
}

/** Timed: good chains add time, and an earned power-up acts before the next drop. */
async function payTimedReward(reward, seconds) {
	addTime(seconds);
	if (reward?.kind) await actAuto(reward.kind);
}

// ---- power-ups ----

/** A Prism with its color picked paints the piece in this slot. */
function paintSlot(kind, slot) {
	if (state.game.usePrism(slot, state.power.color)) showChangedPiece(slot);
}

export async function useRemix() {
	const game = state.game;
	const moves = game.useRemix();
	if (moves) await playPowerMove(game, () => playRemix(game, moves));
}

async function playRemix(game, moves) {
	view.startRemix(moves);
	await waitFor(() => !view.remix);
	// On a crowded board a few matches can remain. They clear like any other chain.
	if (state.game === game) await resolveChain();
}

// ---- Timed: power-ups that act by themselves ----

/** A "Start with a power-up" boost acts at the start of the game. */
async function actStartPowers(game) {
	state.busy = true;
	while (state.game === game && game.bag.length) await actAuto(game.bag[0]);
	if (state.game !== game) return;
	state.busy = false;
	checkEnd();
}

const AUTO_POWERS = { prism: autoPrism, blast: autoBlast, remix: autoRemix };

/**
 * An earned power-up acts by itself, with the same animation as a tapped one, and a sticker with its name.
 * The caller keeps state.busy on while it runs.
 */
async function actAuto(kind) {
	const game = state.game;
	const middle = view.cellCenter((game.cols - 1) / 2, (game.rows - 1) / 2);
	view.effects.sticker({ x: middle.x, y: middle.y, text: POWER_NAMES[kind], sub: '', big: true });
	await AUTO_POWERS[kind](game);
	// A power-up that had nothing to act on is spent all the same: Timed has no bar to keep it in.
	if (state.game === game) game.takeFromBag(kind);
}

function autoPrism(game) {
	if (game.autoPrism() === null) return;
	popTray(game);
	audio.powerUpEarned();
	vibrate(10);
}

async function autoBlast(game) {
	const cell = game.bestBlastCell();
	if (cell && game.useBlast(cell.x, cell.y)) await resolveChain();
}

async function autoRemix(game) {
	const moves = game.useRemix();
	if (moves) await playRemix(game, moves);
}
