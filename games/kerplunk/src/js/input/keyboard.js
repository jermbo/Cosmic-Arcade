// Keyboard play: move along the well, pick a piece, drop it, and pause.
// ← → move · ↓ or Tab next piece · 1 2 3 pick a piece · Space or Enter drop · Esc or P pause
// In Lines, ↑ ↓ move too, and only Tab picks the next piece.
// In Rise: ← → move · ↑ turn · Space or Enter send up · C hold · 1 2 3 use a power-up

import { audio } from '../audio/sound-player.js';
import { $ } from '../app/dom.js';
import { state, view, canAct } from '../play/session.js';
import { dropPiece, DROP_START_BELOW_WELL } from '../play/move.js';
import { placePiece } from '../play/lines-play.js';
import { steerPiece } from '../play/rise-play.js';
import { activatePower } from '../play/use-power-ups.js';
import { pause, resume } from '../play/game-flow.js';

const GAME_KEYS = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' ', 'Enter', 'Tab', '1', '2', '3', 'c', 'C'];
const RISE_KEYS = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'turn', ' ': 'up', Enter: 'up', c: 'hold', C: 'hold' };
const PAUSE_KEYS = ['Escape', 'p', 'P'];

document.addEventListener('keydown', (event) => {
	if (PAUSE_KEYS.includes(event.key)) {
		togglePause(event);
		return;
	}
	if (state.screen !== 'playing' || state.paused) return;
	if (!GAME_KEYS.includes(event.key) || event.ctrlKey || event.metaKey) return;
	event.preventDefault();
	// A focused button would also take the key, so the focus leaves it.
	if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
	if (!canAct() || state.power) return;
	if (state.game.isSteered) steerWithKey(event);
	else moveSelection(event);
});

/** Rise. Holding left or right repeats. Holding another key does not. */
function steerWithKey(event) {
	const control = RISE_KEYS[event.key];
	const canRepeat = control === 'left' || control === 'right';
	if (event.repeat && !canRepeat) return;
	if (control) steerPiece(control);
	else if ('123'.includes(event.key)) activatePower(Number(event.key) - 1);
}

function togglePause(event) {
	if (state.screen !== 'playing') return;
	if (state.paused && !$('screen-pause').hidden) resume();
	else pause();
	event.preventDefault();
}

/** The first key press only shows the selection. After that, the keys move it and drop the piece. */
function moveSelection(event) {
	const hadSelection = Boolean(view.keyCursor);
	if (!hadSelection) view.keyCursor = newSelection();
	const cursor = view.keyCursor;
	switch (event.key) {
		case 'ArrowLeft':
			if (hadSelection) moveCursor(cursor, -1);
			audio.move();
			break;
		case 'ArrowRight':
			if (hadSelection) moveCursor(cursor, 1);
			audio.move();
			break;
		case 'ArrowUp':
		case 'ArrowDown':
			if (state.game.placesFreely) {
				if (hadSelection) moveCursorRow(cursor, event.key === 'ArrowUp' ? -1 : 1);
			} else if (event.key === 'ArrowDown') nextPiece(cursor, 1);
			audio.move();
			break;
		case 'Tab':
			nextPiece(cursor, event.shiftKey ? -1 : 1);
			audio.move();
			break;
		case '1':
		case '2':
		case '3':
			pickSlot(cursor, Number(event.key) - 1);
			break;
		case ' ':
		case 'Enter':
			if (hadSelection) keyDrop();
			break;
	}
}

/** Lines: moves the cursor one row up (-1) or down (1). */
function moveCursorRow(cursor, step) {
	const { pieces, rows } = state.game;
	const piece = pieces[cursor.slot];
	const lastRow = rows - (piece ? piece.h : 1);
	cursor.row = Math.max(0, Math.min(lastRow, Math.min(cursor.row, lastRow) + step));
}

/** The piece starts in the middle of the well. */
function newSelection() {
	const slot = Math.max(0, state.game.pieces.findIndex(Boolean));
	return { slot, col: Math.floor((state.game.cols - 1) / 2), row: Math.floor((state.game.rows - 1) / 2) };
}

/** Moves the cursor one column left (-1) or right (1). The whole piece stays inside the well. */
function moveCursor(cursor, step) {
	const game = state.game;
	const piece = game.pieces[cursor.slot];
	const lastColumn = game.cols - (piece ? piece.w : 1);
	if (step < 0) cursor.col = Math.max(0, Math.min(cursor.col, lastColumn) - 1);
	else cursor.col = Math.min(lastColumn, cursor.col + 1);
}

/** The next tray piece (or the one before, with -1). It skips the empty slots. */
function nextPiece(cursor, direction) {
	const pieces = state.game.pieces;
	const count = pieces.length;
	for (let tries = 0; tries < count; tries++) {
		cursor.slot = (cursor.slot + (direction < 0 ? count - 1 : 1)) % count;
		if (pieces[cursor.slot]) break;
	}
}

function pickSlot(cursor, slot) {
	if (slot < state.game.pieces.length) cursor.slot = slot;
}

function keyDrop() {
	const game = state.game;
	const { slot } = view.keyCursor;
	const piece = game.pieces[slot];
	if (!piece) return;
	const col = Math.min(view.keyCursor.col, game.cols - piece.w);
	const row = Math.min(view.keyCursor.row, game.rows - piece.h);
	if (game.placesFreely ? !game.fitsAt(piece, col, row) : !game.fits(piece, col)) {
		audio.deny();
		view.effects.shake(3);
		return;
	}
	if (game.placesFreely) placePiece({ slot, x: col, y: row });
	else dropPiece({ slot, piece, col, left: col, top: game.rows + DROP_START_BELOW_WELL });
}
