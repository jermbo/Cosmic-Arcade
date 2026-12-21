/**
 * Plays each junction many times with no browser, each time with new traffic.
 * It shows what scores are possible, to set the goals, and checks that a replay gives the same run.
 *
 * Three players:
 * - idle launches and then does nothing. It shows how much the junction does by itself.
 * - random pushes one way and uses the Crashbreaker at a random time.
 * - keen steers at traffic on the way in, then pushes to the nearest vehicle and uses the Crashbreaker when vehicles are close.
 *
 * A fourth player, showman, pushes to the trigger of the big surprise first, and then plays like keen.
 *
 * After that, keen plays the other cars, to compare them.
 *
 * Run: npm run bot [runs] [junction id]
 */
import { CONFIG } from '../src/config.ts';
import type { CarId } from '../src/config.ts';
import { jobDone, LEVELS } from '../src/levels/index.ts';
import type { LevelDef } from '../src/levels/types.ts';
import { quantize } from '../src/sim/replay.ts';
import { makeRng } from '../src/sim/rng.ts';
import { initPhysics, Sim } from '../src/sim/sim.ts';
import type { StepInput } from '../src/sim/sim.ts';

type Player = 'idle' | 'random' | 'keen' | 'showman';

interface Plan {
	seed: number;
	aimSteps: number;
	aim: number;
	steer: number;
	pushX: number;
	pushZ: number;
	breakerAt: number;
}

/** Fills in the push to the nearest vehicle that is not wrecked, and says if enough of them are close. */
function chase(sim: Sim, input: StepInput): void {
	const [px, , pz] = sim.player.pos;
	let best = 60;
	let close = 0;
	for (const e of sim.entities) {
		if (e.state !== 'driving' && e.state !== 'parked') continue;
		if (e === sim.player) continue;
		const dx = e.pos[0] - px;
		const dz = e.pos[2] - pz;
		const d = Math.hypot(dx, dz);
		if (d < CONFIG.breaker.radius) close++;
		if (d >= best || d < 0.1) continue;
		best = d;
		input.nx = dx / d;
		input.nz = dz / d;
	}
	input.breaker = close >= 3;
}

/** Steers to where a vehicle ahead will be, as a player does. */
function steerAt(sim: Sim): number {
	const [px, , pz] = sim.player.pos;
	const way = (sim.heading * Math.PI) / 180;
	let best = 0.5;
	let steer = 0;
	for (const e of sim.entities) {
		if (e === sim.player || e.kind === 'barrel' || (e.state !== 'driving' && e.state !== 'parked')) continue;
		const t = Math.hypot(e.pos[0] - px, e.pos[2] - pz) / sim.level.launch.speed;
		if (t > 1.4) continue;
		const dx = e.pos[0] + Math.sin(e.yaw) * e.speed * t - px;
		const dz = e.pos[2] + Math.cos(e.yaw) * e.speed * t - pz;
		const off = Math.atan2(dx * Math.cos(way) - dz * Math.sin(way), dx * Math.sin(way) + dz * Math.cos(way));
		if (Math.abs(off) >= best) continue;
		best = Math.abs(off);
		steer = Math.max(-1, Math.min(1, off * 8));
	}
	return steer;
}

function play(level: LevelDef, plan: Plan, player: Player, car: CarId) {
	const sim = new Sim(level, plan.seed, car);
	const input: StepInput = { aim: 0, launch: false, steer: 0, nx: 0, nz: 0, breaker: false, power: false, realMs: 0 };
	// The slow motion of the game, so the clock of the run is right.
	let impactSlow = 0;
	let blastSlow = 0;
	let crashSteps = 0;
	let driveSteps = 0;
	let power = 0;
	let steps = 0;
	let firstHit = false;
	let blasts = 0;
	let real = 0;
	while (sim.phase !== 'done' && steps < 60 * 200) {
		const crash = sim.phase === 'crash';
		input.aim = plan.aim;
		input.launch = sim.phase === 'aim' && steps >= plan.aimSteps;
		input.steer = sim.phase !== 'approach' ? 0 : player === 'keen' || player === 'showman' ? steerAt(sim) : player === 'idle' ? 0 : plan.steer;
		input.nx = 0;
		input.nz = 0;
		input.breaker = false;
		input.power = false;
		if (crash) {
			crashSteps++;
			if (player === 'keen' || player === 'showman') chase(sim, input);
			if (player === 'showman' && sim.surprise.state === 'armed') {
				const t = sim.surprise.trigger.pos;
				const dx = t[0] - sim.player.pos[0];
				const dz = t[2] - sim.player.pos[2];
				const d = Math.hypot(dx, dz) || 1;
				input.nx = dx / d;
				input.nz = dz / d;
				input.breaker = d < CONFIG.breaker.radius;
			}
			input.power = player === 'keen' && crashSteps % 45 === 40;
			if (player === 'random') {
				input.nx = plan.pushX;
				input.nz = plan.pushZ;
				input.breaker = crashSteps >= plan.breakerAt;
			}
		}
		if (sim.phase === 'approach' && player === 'keen') {
			driveSteps++;
			if (car === 'trickster') input.power = driveSteps > 36;
			if (car === 'bruiser') input.power = driveSteps > 75;
		}
		const feel = CONFIG.feel;
		const scale = Math.min(impactSlow > 0 ? feel.impactTimeScale : 1, blastSlow > 0 ? feel.blastTimeScale : 1, sim.aftertouchActive ? CONFIG.aftertouch.timeScale : 1);
		input.realMs = (CONFIG.physics.step * 1000) / scale;
		sim.step(quantize(input));
		impactSlow -= input.realMs / 1000;
		blastSlow -= input.realMs / 1000;
		if (sim.phase !== 'aim') real += input.realMs / 1000;
		for (const e of sim.events) {
			if (e.type === 'firstHit') impactSlow = feel.impactCamTime;
			if (e.type === 'blast' && e.source !== 'car') blastSlow = feel.blastSlowTime;
			if (e.type === 'firstHit') firstHit = true;
			if (e.type === 'blast' && e.source === 'car') blasts++;
		}
		sim.events.length = 0;
		steps++;
	}
	const { money, bestChain: chain, wrecks, bonus, breakerCount: breakers } = sim;
	power = sim.powerCount;
	const facts = sim.facts();
	const result = { facts, money, chain, wrecks, time: real, bonus: { ...bonus }, breakers, power, blasts, firstHit, steps, px: sim.player.pos[0], pz: sim.player.pos[2] };
	sim.free();
	return result;
}

await initPhysics();
const runs = Number(process.argv[2] ?? 40);
const only = process.argv[3];
for (const level of LEVELS) {
	if (only && level.id !== only) continue;
	console.log(level.id);
	for (const [player, car] of [['idle', 'boomer'], ['random', 'boomer'], ['keen', 'boomer'], ['showman', 'boomer'], ['keen', 'trickster'], ['keen', 'hopper'], ['keen', 'bruiser']] as const) {
		const rng = makeRng(7);
		const results = [];
		let ms = 0;
		let steps = 0;
		for (let i = 0; i < runs; i++) {
			const plan: Plan = {
				seed: Math.floor(rng() * 0xffffffff),
				aimSteps: Math.floor(rng() * 600),
				aim: (rng() * 2 - 1) * 10,
				steer: (rng() * 2 - 1) * 0.1,
				pushX: rng() * 2 - 1,
				pushZ: rng() * 2 - 1,
				breakerAt: 30 + Math.floor(rng() * 150),
			};
			const start = performance.now();
			const a = play(level, plan, player, car);
			ms += performance.now() - start;
			steps += a.steps;
			if (i < 3) {
				const b = play(level, plan, player, car);
				if (a.money !== b.money || a.px !== b.px || a.pz !== b.pz) console.log(`  !! a replay gave a different run (${a.money} vs ${b.money})`);
			}
			results.push(a);
		}
		const spread = (key: 'money' | 'chain' | 'wrecks' | 'time' | 'breakers' | 'power' | 'blasts', digits = 0): string => {
			const sorted = results.map((r) => r[key]).sort((x, y) => x - y);
			return [0.1, 0.5, 0.9].map((f) => sorted[Math.min(runs - 1, Math.floor(f * runs))].toFixed(digits)).join('/');
		};
		const mean = (key: 'bus' | 'tanker' | 'barrel'): string => (results.reduce((sum, r) => sum + r.bonus[key], 0) / runs).toFixed(1);
		const fact = (id: 'surpriseHits' | 'height'): string => {
			const sorted = results.map((r) => r.facts[id]).sort((x, y) => x - y);
			return [0.1, 0.5, 0.9].map((f) => sorted[Math.min(runs - 1, Math.floor(f * runs))]).join('/');
		};
		const hits = results.filter((r) => r.firstHit).length;
		console.log(
			`  ${player.padEnd(6)} ${car.padEnd(9)} p10/p50/p90: money ${spread('money')} | chain ${spread('chain')} | wrecks ${spread('wrecks')} | real seconds ${spread('time', 1)} | breakers ${spread('breakers')} | power ${spread('power')} | car blasts ${spread('blasts')} | mean bus ${mean('bus')} tanker ${mean('tanker')} barrel ${mean('barrel')} | hit ${hits}/${runs} | surprise ${results.filter((r) => r.facts.surprise > 0).length}/${runs} wrecks ${fact('surpriseHits')} | height ${fact('height')} | jobs ${level.jobs.map((job) => results.filter((r) => jobDone(job, r.facts, car)).length).join(' ')} | ${(ms / steps).toFixed(2)} ms/step`,
		);
	}
}
