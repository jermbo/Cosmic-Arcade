// Kerfloat in the page: time moves the floating piece, the player steers it, and a piece that comes to rest
// clears the full rows. (The rules are in rules/rise/rise-game.js.)

import { $, bump } from '../app/dom.js';
import { audio } from '../audio/sound-player.js';
import { state, view, vibrate, waitFor, canAct, requestFrame } from './session.js';
import { announceReward, resolveChain } from './turn.js';
import { checkEnd } from './game-end.js';
import { isTimedMode } from '../rules/modes.js';
import { RISE_TIME, timeForLines } from '../rules/timed-mode.js';
import { addTime } from '../screens/hud.js';

const LONGEST_REST = 0.1; // seconds: the main loop rests at most this long while a piece floats
const LONGEST_STEP = 0.15; // seconds: a late frame never floats the piece on more than this

/** What the page asks of a game (see game-plays.js). */
export const risePlay = {
	hasTray: false,
	start: bringNextPiece,
	goOn: bringNextPiece,
	usePower,
};

/** Called every frame. Lets the piece float on, and locks it when it has come to rest. */
export function runRise(seconds) {
	if (!canSteer()) return;
	if (state.game.float(Math.min(LONGEST_STEP, seconds))) lockPiece();
}

/** How many frames a second a floating piece needs, so the next frame comes when it moves up a row. 0 when none floats. */
export function framesUntilFloat() {
	if (!canSteer()) return 0;
	return 1 / Math.min(LONGEST_REST, Math.max(0.001, state.game.secondsToNextMove));
}

/** Only Kerfloat has an active piece, so this is false in the other games. */
const canSteer = () => canAct() && Boolean(state.game.active);

/** What each control does. Each one returns true when it did something. */
const MOVES = {
	left: () => state.game.steer(-1),
	right: () => state.game.steer(1),
	turn: () => state.game.turnActive(),
};

/** A control: 'left', 'right', 'turn', 'up' or 'hold'. */
export function steerPiece(control) {
	if (!canSteer()) return;
	requestFrame(); // a button that is held down repeats from a timer, and that does not wake the loop
	if (control === 'up') {
		state.game.sendUp();
		view.effects.shake(3);
		lockPiece();
		return;
	}
	if (control === 'hold') holdPiece();
	else if (MOVES[control]()) audio.move();
}

function holdPiece() {
	const { game } = state;
	const nextId = game.pieces[0].id;
	if (!game.hold()) {
		audio.deny();
		return;
	}
	audio.pick();
	vibrate(6);
	if (game.pieces[0].id !== nextId) view.pieceSpawned(0);
}

/** The piece follows the finger to this column, as far as the stack lets it. */
export function dragPieceTo(column) {
	if (!canSteer()) return;
	const { game } = state;
	const from = game.active.x;
	while (game.active.x !== column && game.steer(Math.sign(column - game.active.x)));
	if (game.active.x !== from) audio.move();
}

/** The piece rises one row with the finger. Returns false when something is in the way. */
export function liftPiece() {
	return canSteer() && state.game.lift();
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
	if (game.level > levelBefore) showLevelUp(game);
	bringNextPiece();
}

function showLevelUp(game) {
	const spot = view.cellCenter((game.cols - 1) / 2, game.rows * 0.4);
	view.effects.sticker({ ...spot, text: `Level ${game.level}!`, sub: 'faster · more points', big: true });
	bump($('level-count'));
	audio.powerUpEarned();
}

/** The next piece comes in at the bottom. With no room for it, the game ends. */
function bringNextPiece() {
	state.game.spawn();
	view.pieceSpawned(0);
	state.busy = false;
	checkEnd();
}

/** A tap on a power-up. Each one acts at once. */
async function usePower(kind) {
	const game = state.game;
	if (!canSteer()) return;
	if (!USE_POWER[kind](game)) return audio.deny();
	audio.powerUpEarned();
	vibrate(10);
	if (kind === 'clear') await playClear(game);
}

const USE_POWER = { slow: (game) => game.useSlow(), bomb: (game) => game.useBomb(), clear: (game) => game.useClear() };

async function playClear(game) {
	state.busy = true;
	view.effects.shake(8);
	audio.blast();
	await resolveChain();
	await waitFor(() => view.settled);
	if (state.game !== game) return;
	state.busy = false;
}
