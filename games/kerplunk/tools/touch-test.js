// A finger on the canvas: dragging pieces, tapping power-ups, and steering in Kerfloat.
import test from 'node:test';
import assert from 'node:assert/strict';
import { openGame, run, tapButton, finger } from './fake-page.js';
import { fillWell, pieceFrom } from './test-boards.js';
import { previewClear } from '../src/js/view/ghost.js';

const { state, view } = await openGame();

async function play(mode) {
	if (state.screen !== 'title') tapButton('quit');
	tapButton('play', { mode });
	await run(1.5);
}

/** The middle of a tray slot. */
function slotPoint(slot) {
	const { x, y, w, h } = view.slots[slot];
	return { x: x + w / 2, y: y + h / 2 };
}

/** Where a finger must be to hold this piece with its top left corner at (col, row). The piece floats above the finger. */
const pointToHold = (piece, col, row) => ({
	x: view.boardX + (col + piece.w / 2) * view.cell,
	y: view.boardY + (row + piece.h + 1.1) * view.cell,
});

/** Moves a finger from one point to another in this many seconds, one move in each frame. */
async function slide(from, to, seconds) {
	const frames = Math.max(1, Math.round(seconds * 60));
	for (let frame = 1; frame <= frames; frame++) {
		const part = frame / frames;
		finger.move({ x: from.x + (to.x - from.x) * part, y: from.y + (to.y - from.y) * part });
		await run(1 / 60);
	}
}

async function drag(from, to) {
	finger.down(from);
	await slide(from, to, 0.2);
	finger.up(to);
}

// ---- Kerblam and Kersplat ----

test('a dragged piece goes where the finger holds it', async () => {
	await play('lines');
	const piece = (state.game.pieces[0] = pieceFrom(['##']));
	await drag(slotPoint(0), pointToHold(piece, 3, 5));
	assert.ok(state.game.get(3, 5) && state.game.get(4, 5));
	assert.equal(state.game.blockCount(), 2);
});

test('a piece dropped on other blocks goes back to its slot', async () => {
	await play('lines');
	fillWell(state.game, Array(8).fill('########'));
	const piece = (state.game.pieces[0] = pieceFrom(['##']));
	await drag(slotPoint(0), pointToHold(piece, 3, 5));
	assert.equal(state.game.pieces[0], piece);
	assert.equal(state.game.turn, 0);
	assert.equal(view.returning?.slot, 0, 'it flies back');
});

test('a dragged piece of Kersplat drops into the column under it', async () => {
	await play('endless');
	const piece = (state.game.pieces[1] = pieceFrom(['#', '#']));
	await drag(slotPoint(1), pointToHold(piece, 2, 4));
	await run(1);
	assert.equal(state.game.turn, 1);
	assert.equal(state.game.height(2), 2);
});

test('the marks of what would clear are new after the board changes under a held piece', async () => {
	await play('lines');
	fillWell(state.game, ['######..']);
	const piece = (state.game.pieces[0] = pieceFrom(['##']));
	const from = slotPoint(0);
	const to = pointToHold(piece, 6, 0);
	finger.down(from);
	await slide(from, to, 0.2);
	assert.equal(previewClear(view).cells.size, 8);
	state.game.bag = ['blast'];
	state.game.useBlast(1, 0);
	state.game.resolveStep();
	assert.equal(previewClear(view).cells.size, 0);
	finger.up(to);
});

test('many moves between two frames count as one, and the last one wins', async () => {
	await play('lines');
	const piece = (state.game.pieces[0] = pieceFrom(['##']));
	finger.down(slotPoint(0));
	for (let col = 0; col <= 5; col++) finger.move(pointToHold(piece, col, 2));
	assert.equal(state.drag.moved, false, 'it waits for the next frame');
	await run(1 / 60);
	assert.equal(state.drag.geometry.col, 5);
	finger.up(pointToHold(piece, 5, 2));
	assert.ok(state.game.get(5, 2));
});

test('a piece goes where the finger was last, also when it lets go before the next frame', async () => {
	await play('lines');
	const piece = (state.game.pieces[0] = pieceFrom(['##']));
	finger.down(slotPoint(0));
	finger.move(pointToHold(piece, 1, 2));
	await run(1 / 60);
	finger.move(pointToHold(piece, 4, 6));
	finger.up(pointToHold(piece, 4, 6));
	assert.ok(state.game.get(4, 6));
});

// ---- Kerfloat ----

const MIDDLE = { x: 150, y: 350 };

/** Starts Kerfloat with a flat piece of 3 in the middle of an empty well. */
async function playRise() {
	await play('rise');
	const { game } = state;
	fillWell(game, []);
	game.active = { ...pieceFrom(['###']), x: 3, y: 12 };
	return game;
}

test('a finger that goes sideways takes the piece along', async () => {
	const game = await playRise();
	const to = { x: MIDDLE.x - view.cell * 2, y: MIDDLE.y };
	finger.down(MIDDLE);
	await slide(MIDDLE, to, 0.3);
	assert.equal(game.active.x, 1);
	finger.up(to);
	assert.equal(game.active.x, 1);
	assert.equal(game.turn, 0, 'a sideways drag does not send the piece');
});

test('a slow drag up lifts the piece with the finger', async () => {
	const game = await playRise();
	const to = { x: MIDDLE.x, y: MIDDLE.y - view.cell * 3 };
	finger.down(MIDDLE);
	await slide(MIDDLE, to, 0.5);
	assert.ok(game.active.y <= 9 && game.active.y >= 8, `row ${game.active.y}`); // it also floats on its own
	assert.equal(game.active.x, 3);
	finger.up(to);
});

test('a tap turns the piece', async () => {
	const game = await playRise();
	finger.down(MIDDLE);
	finger.up(MIDDLE);
	assert.deepEqual([game.active.w, game.active.h], [1, 3]);
});

test('a flick up sends the piece to the ceiling', async () => {
	const game = await playRise();
	const to = { x: MIDDLE.x, y: MIDDLE.y - 60 };
	finger.down(MIDDLE);
	await slide(MIDDLE, to, 0.05);
	finger.up(to);
	await run(0.3);
	assert.equal(game.turn, 1);
	assert.ok(game.get(3, 0) && game.get(4, 0) && game.get(5, 0));
});

test('a flick down holds the piece', async () => {
	const game = await playRise();
	const { id } = game.active;
	const to = { x: MIDDLE.x, y: MIDDLE.y + 60 };
	finger.down(MIDDLE);
	await slide(MIDDLE, to, 0.05);
	finger.up(to);
	assert.equal(game.held.id, id);
});
