// Counts the frames that the real main loop draws. A still screen must draw none (docs/standards/performance.md).
import test from 'node:test';
import assert from 'node:assert/strict';
import { openGame, run, tapButton, pressKey, elementById, holdSteerButton, letGoOfSteerButton } from './fake-page.js';

const { state, view, framesPerSecond } = await openGame();

/** Starts a game of a mode from the title, and waits until its first animations are over. */
async function play(mode, options = {}) {
	if (state.screen !== 'title') tapButton('quit');
	tapButton('play', { mode, ...options });
	await run(1);
}

test('the title screen draws no frames', async () => {
	await run(1);
	assert.equal(await framesPerSecond(3), 0);
});

for (const mode of ['endless', 'lines']) {
	test(`a still board of ${mode} draws no frames`, async () => {
		await play(mode);
		await run(1);
		assert.equal(await framesPerSecond(3), 0);
	});
}

test('a pause in the middle of a move draws no frames, and the move goes on after it', async () => {
	await play('endless');
	pressKey(' '); // shows the selection
	pressKey(' '); // drops the piece
	await run(0.05);
	assert.equal(state.busy, true);
	pressKey('p');
	await run(1);
	assert.equal(await framesPerSecond(3), 0);
	tapButton('resume');
	await run(2);
	assert.equal(state.busy, false);
	assert.equal(state.game.turn, 1);
});

test('a floating piece draws few frames, but still floats at the right speed', async () => {
	await play('rise');
	const rowBefore = state.game.active.y;
	const fps = await framesPerSecond(4);
	assert.ok(fps > 5 && fps < 32, `${fps} frames a second`);
	assert.equal(rowBefore - state.game.active.y, Math.round(4 / state.game.stepSeconds));
});

test('a held button of Kerfloat shows each step at once', async () => {
	await play('rise');
	await run(1);
	holdSteerButton('left');
	await run(0.45);
	assert.equal(state.game.active.x, 0);
	assert.ok(await framesPerSecond(0.1) > 50);
	letGoOfSteerButton();
});

for (const mode of ['timed', 'linesTimed', 'riseTimed']) {
	test(`the game over screen of ${mode} draws no frames when the time runs out`, async () => {
		await play(mode);
		state.timeLeft = 0.2;
		await run(5);
		assert.equal(state.screen, 'over');
		assert.equal(await framesPerSecond(3), 0);
	});
}

test('the clock of a Timed game draws about 20 frames a second', async () => {
	await play('linesTimed');
	await run(1);
	const fps = await framesPerSecond(3);
	assert.ok(fps > 10 && fps <= 21, `${fps} frames a second`);
	assert.equal(elementById('time-box').hidden, false);
	assert.equal(view.motion, '');
});
