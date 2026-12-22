// Touch and mouse while a power-up waits for its target: a color, a tray piece, or a place to blast.

import { audio } from '../audio/sound-player.js';
import { capturePointer } from '../app/dom.js';
import { canvas, state, view, canAct, setPower } from '../play/session.js';
import { playOf } from '../play/game-plays.js';
import { fireBlast } from '../play/power-moves.js';
import { barButtonAt } from '../view/power-bar.js';
import { cellAt, slotAt } from '../view/under-finger.js';

/** What a touch does at each stage of a power-up. */
const STAGES = { color: pickColor, piece: pickPiece, aim: startAiming };

export function powerPointerDown(event, point) {
	if (barButtonAt(view, point)?.type === 'cancel') {
		audio.ui();
		setPower(null);
		return;
	}
	STAGES[state.power.stage](event, point);
}

/** A Prism: its color first, then the piece. */
function pickColor(event, point) {
	const button = barButtonAt(view, point);
	if (button?.type !== 'color') return;
	audio.ui();
	state.power.color = button.color;
	state.power.stage = 'piece';
}

function pickPiece(event, point) {
	const slot = slotAt(view, point);
	if (slot !== null && state.game.pieces[slot]) playOf(state.game).usePowerOnSlot(state.power.kind, slot);
}

// ---- the Blast: the finger aims it while it is down, and the Blast fires when it lets go ----

function startAiming(event, point) {
	const cell = cellAt(view, point);
	if (!cell) return;
	state.aiming = event.pointerId;
	view.aim = cell;
	capturePointer(canvas, event.pointerId);
}

/** A mouse previews the Blast as it moves. A finger aims only while it is down. */
export function aimBlast(event, point) {
	const cell = cellAt(view, point);
	if (cell && (event.pointerType === 'mouse' || state.aiming === event.pointerId)) view.aim = cell;
}

/** Letting go of the well fires the Blast where the finger is. */
export function releaseBlast(point) {
	state.aiming = null;
	const cell = cellAt(view, point);
	if (cell && canAct()) fireBlast(cell.x, cell.y);
	else view.aim = null;
}

export function stopAiming() {
	if (state.aiming === null) return;
	state.aiming = null;
	view.aim = null;
}
