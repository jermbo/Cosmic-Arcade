// The keys of a game with a tray: move the selection, pick a piece, and drop it.
// ← → move · Tab next piece · 1 2 3 pick a piece · Space or Enter drop
// ↑ ↓ move too in Kerblam. In Kersplat, ↓ is the next piece.
//
// The first key press only shows the selection. After that, the keys move it.

import { audio } from '../audio/sound-player.js';
import { state, view } from '../play/session.js';
import { playOf } from '../play/game-plays.js';

const picksRow = () => state.game.rules === 'lines';

/** What each key does to the selection: { slot, col, row }. */
const MOVES = {
	ArrowLeft: (cursor) => moveColumn(cursor, -1),
	ArrowRight: (cursor) => moveColumn(cursor, 1),
	ArrowUp: (cursor) => picksRow() && moveRow(cursor, -1),
	ArrowDown: (cursor) => (picksRow() ? moveRow(cursor, 1) : nextPiece(cursor, 1)),
};

export function pressTrayKey(event) {
	const wasShown = Boolean(view.keyCursor);
	view.keyCursor ??= newSelection();
	const { key } = event;
	if ('123'.includes(key)) pickSlot(view.keyCursor, Number(key) - 1);
	else if (key === ' ' || key === 'Enter') {
		if (wasShown) dropSelected();
	} else if (key === 'Tab') {
		nextPiece(view.keyCursor, event.shiftKey ? -1 : 1);
		audio.move();
	} else if (MOVES[key]) {
		if (wasShown) MOVES[key](view.keyCursor);
		audio.move();
	}
}

/** The piece starts in the middle of the well. */
function newSelection() {
	const { pieces, cols, rows } = state.game;
	return { slot: Math.max(0, pieces.findIndex(Boolean)), col: Math.floor((cols - 1) / 2), row: Math.floor((rows - 1) / 2) };
}

/** One column left (-1) or right (1). The whole piece stays inside the well. */
function moveColumn(cursor, step) {
	const lastColumn = state.game.cols - (state.game.pieces[cursor.slot]?.w ?? 1);
	cursor.col = stepInside(cursor.col, step, lastColumn);
}

/** One row up (-1) or down (1). */
function moveRow(cursor, step) {
	const lastRow = state.game.rows - (state.game.pieces[cursor.slot]?.h ?? 1);
	cursor.row = stepInside(cursor.row, step, lastRow);
}

const stepInside = (place, step, last) => Math.max(0, Math.min(last, Math.min(place, last) + step));

/** The next tray piece (or the one before, with -1). It skips the empty slots. */
function nextPiece(cursor, direction) {
	const { pieces } = state.game;
	for (let tries = 0; tries < pieces.length; tries++) {
		cursor.slot = (cursor.slot + direction + pieces.length) % pieces.length;
		if (pieces[cursor.slot]) return;
	}
}

function pickSlot(cursor, slot) {
	if (slot < state.game.pieces.length) cursor.slot = slot;
}

function dropSelected() {
	const { game } = state;
	const { slot } = view.keyCursor;
	const piece = game.pieces[slot];
	if (!piece) return;
	const { col, row, valid } = view.gameView.keyPlace(game, piece, view.keyCursor);
	if (valid) {
		playOf(game).placePiece({ slot, col, row });
		return;
	}
	audio.deny();
	view.effects.shake(3);
}
