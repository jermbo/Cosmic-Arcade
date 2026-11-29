// Checks the rules and the rival. Runs before every build: npm test -w bobble
import assert from 'node:assert/strict';
import { rivalAction } from '../src/core/ai.ts';
import type { Level } from '../src/core/game.ts';
import { act, newGame } from '../src/core/game.ts';
import type { Placed } from '../src/core/rules.ts';
import { CELLS, FLEET, MISS, around, canPlace, cellsOf, fire, flareArea, isComplete, newSea, occupancy, randomFleet, rippleAt, rowTotal } from '../src/core/rules.ts';

// Placement: in bounds, no overlap, touching is fine.
{
	assert.equal(cellsOf(5, 6, 'h'), null, 'runs off the right edge');
	assert.equal(cellsOf(5, 60, 'v'), null, 'runs off the bottom');
	assert.deepEqual(cellsOf(3, 7, 'h'), [7, 8, 9]);
	const fleet: Placed[] = [{ id: 'ferry', at: 0, dir: 'h' }];
	assert.ok(!canPlace(fleet, { id: 'dinghy', at: 4, dir: 'v' }), 'overlap');
	assert.ok(canPlace(fleet, { id: 'dinghy', at: 10, dir: 'h' }), 'touching');
	assert.ok(canPlace(fleet, { id: 'ferry', at: 3, dir: 'h' }), 'a boat can move over its own old spot');
}

// Random fleets are whole and legal.
for (let k = 0; k < 200; k++) {
	const f = randomFleet();
	assert.ok(isComplete(f));
	const cells = occupancy(f).filter((x) => x !== null).length;
	assert.equal(cells, FLEET.reduce((s, b) => s + b.len, 0));
}

// Shots, ripples, sinking.
{
	const fleet: Placed[] = [
		{ id: 'ferry', at: 0, dir: 'h' },
		{ id: 'trawler', at: 20, dir: 'h' },
		{ id: 'sailboat', at: 40, dir: 'h' },
		{ id: 'tug', at: 60, dir: 'h' },
		{ id: 'dinghy', at: 80, dir: 'h' },
	];
	let sea = newSea(fleet);
	assert.equal(rippleAt(fleet, 10), 4, 'A1, A2, C1 and C2 are around B1');
	const miss = fire(sea, 10)!;
	assert.equal(miss.result.hit, false);
	assert.equal(miss.result.ripple, around(10).filter((j) => occupancy(fleet)[j]).length);
	assert.equal(miss.sea.shots[10], MISS);
	assert.equal(fire(miss.sea, 10), null, 'no second shot at one cell');
	sea = miss.sea;
	const a = fire(sea, 80)!;
	assert.equal(a.result.sunk, null);
	const b = fire(a.sea, 81)!;
	assert.equal(b.result.sunk, 'dinghy', 'two hits sink the Dinghy');
	assert.equal(rowTotal(fleet, 0), 5);
	assert.deepEqual(flareArea(0), [0, 1, 10, 11], 'a Flare in the corner is cut to 2×2');
}

// Charms: a sink gives a charm, Spyglass and Gull keep the turn, Flare uses it.
{
	const mine = randomFleet();
	const theirs: Placed[] = [
		{ id: 'ferry', at: 0, dir: 'h' },
		{ id: 'trawler', at: 20, dir: 'h' },
		{ id: 'sailboat', at: 40, dir: 'h' },
		{ id: 'tug', at: 60, dir: 'h' },
		{ id: 'dinghy', at: 80, dir: 'h' },
	];
	let g = newGame('easy', mine, theirs);
	const miss = act(g, 'you', { kind: 'shoot', i: 90 })!;
	assert.equal(miss.game.turn, 'rival', 'a miss passes the turn');
	const hit = act(g, 'you', { kind: 'shoot', i: 80 })!;
	assert.equal(hit.game.turn, 'you', 'a hit shoots again');
	assert.ok(hit.goAgain && !hit.endsTurn);
	g = hit.game;
	const r = act(g, 'you', { kind: 'shoot', i: 81 }, () => 0)!;
	assert.deepEqual(r.found, ['flare']);
	g = { ...r.game, turn: 'you', charms: { ...r.game.charms, you: ['flare', 'spyglass', 'gull'] } };
	// The Spyglass at A6 sees A5, A6, A7 and B6 (no row above). Only A5 is the Ferry.
	const spy = act(g, 'you', { kind: 'spyglass', i: 5 })!;
	assert.deepEqual(
		spy.peeks!.map((x) => [x.i, x.ship]),
		[
			[4, true],
			[5, false],
			[6, false],
			[15, false],
		],
	);
	assert.equal(spy.game.turn, 'you', 'Spyglass is free');
	const gull = act(spy.game, 'you', { kind: 'gull', row: 2 })!;
	assert.equal(gull.row!.total, 4);
	assert.equal(gull.game.turn, 'you', 'Gull is free');
	const flare = act(gull.game, 'you', { kind: 'flare', i: 11 })!;
	assert.equal(flare.shots.length, 9);
	assert.ok(flare.shots.some((s) => s.hit));
	assert.equal(flare.game.turn, 'rival', 'Flare uses the turn, even with hits');
	assert.equal(flare.game.charms.you.length, 0);
}

// The rival: every action is legal, every game ends, and the levels are in order.
function shotsToWin(level: Level): number {
	let g = newGame(level, randomFleet(), randomFleet());
	g = { ...g, turn: 'rival' };
	let guard = 0;
	let usedFree = false;
	while (!g.winner) {
		// The player side passes, so the rival plays every turn.
		if (g.turn === 'you') g = { ...g, turn: 'rival' };
		const a = rivalAction(g, 'rival', usedFree);
		const r = act(g, 'rival', a);
		assert.ok(r, `${level} made a legal move: ${JSON.stringify(a)}`);
		if (a.kind === 'spyglass' || a.kind === 'gull') usedFree = true;
		if (r.endsTurn) usedFree = false;
		g = r.game;
		assert.ok(++guard < CELLS * 3, 'the game ends');
	}
	return g.shots.rival;
}

const t0 = performance.now();
const avg = (level: Level, games: number) => Array.from({ length: games }, () => shotsToWin(level)).reduce((s, x) => s + x, 0) / games;
const easy = avg('easy', 60);
const medium = avg('medium', 60);
const hard = avg('hard', 60);
console.log(`Shots to win: Easy ${easy.toFixed(1)}, Medium ${medium.toFixed(1)}, Hard ${hard.toFixed(1)}.`);
assert.ok(medium < easy - 8, 'Medium beats Easy');
assert.ok(hard < medium - 4, 'Hard beats Medium');
console.log(`Rules and rival OK (${Math.round(performance.now() - t0)} ms).`);
