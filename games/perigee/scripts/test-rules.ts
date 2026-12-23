// Checks the rules with no screen: node scripts/test-rules.ts
import assert from 'node:assert/strict';
import { steerByItself } from '../src/core/bot.ts';
import { act, createRun, multiplier, stepRun } from '../src/core/run.ts';
import { trackPoint } from '../src/core/track.ts';
import { CHASE } from '../src/core/tuning.ts';
import type { Run, RunEvent, WorldId } from '../src/core/types.ts';

const STEP = 1 / 120;
const WORLDS: readonly WorldId[] = ['ring', 'temple'];

type Watcher = (run: Run, events: RunEvent[]) => void;

function play(run: Run, seconds: number, player: (run: Run) => void, watch?: Watcher) {
	for (let time = 0; time < seconds && !run.isOver; time += STEP) {
		player(run);
		stepRun(run, STEP);
		watch?.(run, run.events.splice(0));
	}
	return run;
}

const tests: Record<string, () => void> = {
	'a good player survives three minutes in both worlds'() {
		for (const world of WORLDS) for (let seed = 1; seed <= 25; seed++) {
			let hits = 0;
			const run = play(createRun(world, seed), 180, steerByItself, (_, events) => { hits += events.filter((event) => event.type === 'hit').length; });
			assert.equal(run.isOver, false, `${world} ${seed} ended: ${run.endReason} at ${Math.round(run.at)} m`);
			assert.equal(hits, 0, `${world} ${seed} was hit ${hits} times`);
		}
	},
	'doing nothing ends the run fast'() {
		for (const world of WORLDS) for (let seed = 1; seed <= 10; seed++) {
			const run = play(createRun(world, seed), 30, () => {});
			assert.ok(run.isOver && run.seconds < 15, `${world} ${seed} lasted ${run.seconds.toFixed(1)} s`);
		}
	},
	'the runner never jumps to another place, also at corners and gates'() {
		const run = createRun('temple', 4);
		let last = trackPoint(run.leg, run.at, run.across, 0, 0);
		play(run, 120, steerByItself, () => {
			const now = trackPoint(run.leg, run.at, run.across, 0, 0);
			assert.ok(Math.hypot(now.x - last.x, now.z - last.z) < 1.4, `jumped at ${Math.round(run.at)} m`);
			last = now;
		});
		assert.ok(run.stats.corners > 3, `only ${run.stats.corners} corners`);
	},
	'missing a corner ends the run at the wall'() {
		const run = createRun('temple', 2);
		play(run, 180, (now) => { if (!now.corners.some((corner) => !corner.isDone && corner.at - now.at < 40)) steerByItself(now); });
		assert.ok(run.endReason === 'wall' || run.endReason === 'fell', String(run.endReason));
	},
	'closer pays more, but not right after a hit'() {
		const run = createRun('ring', 1);
		assert.equal(multiplier(run), 1);
		run.danger = CHASE.double;
		assert.equal(multiplier(run), 2);
		run.danger = CHASE.triple;
		assert.equal(multiplier(run), 3);
		run.shakenLeft = 1;
		assert.equal(multiplier(run), 1);
	},
	'a surge smashes through and flies over gaps'() {
		for (const world of WORLDS) for (let seed = 1; seed <= 10; seed++) {
			const run = createRun(world, seed);
			let smashes = 0;
			play(run, 25, (now) => { now.powers.surge = 1; }, (_, events) => { smashes += events.filter((event) => event.type === 'smash').length; });
			assert.equal(run.isOver, false, `${world} ${seed}: ${run.endReason}`);
			assert.ok(smashes > 5);
		}
	},
	'the end of a surge is safe'() {
		for (const world of WORLDS) for (let seed = 1; seed <= 40; seed++) {
			const run = createRun(world, seed);
			play(run, 5 + seed * 0.13, (now) => { now.powers.surge = 0.5; });
			play(run, 25, steerByItself);
			assert.equal(run.isOver, false, `${world} ${seed}: ${run.endReason} at ${Math.round(run.at)} m`);
		}
	},
	'a shield takes one hit'() {
		const run = createRun('ring', 3);
		run.powers.shield = 1;
		play(run, 2.6, () => {});
		assert.equal(run.powers.shield, 0);
		assert.equal(run.danger, 0);
	},
	'a late dodge is a close call'() {
		const run = createRun('ring', 3);
		const isOpen = (lane: number) => !run.hazards.some((hazard) => hazard.lane === lane && hazard.kind === 'block' && hazard.at < 70);
		const wall = run.hazards[0].at;
		play(run, 2.6, (now) => { if (wall - now.at < 5 && now.lane === 0) act(now, isOpen(-1) ? 'left' : 'right'); });
		assert.equal(run.stats.closeCalls, 1);
		assert.ok(run.danger > 0);
	},
};

for (const [name, test] of Object.entries(tests)) {
	test();
	console.log(`ok  ${name}`);
}
for (const world of WORLDS) {
	const { stats } = play(createRun(world, 7), 120, steerByItself);
	console.log(world, Object.fromEntries(Object.entries(stats).map(([key, value]) => [key, Math.round(value)])));
}
