// Plays the game with a robot player and prints the pace. Run: npm run sim -w merge-conflict
// Options: --seed 7, --verbose (a line for each minute),
// --calibrate (claim each round at its target minute, to see the numbers a goal can ask for).
import { MANAGER_LIST, PRODUCTS, UPGRADES, WORKERS, type WorkerDef } from '#catalog';
import { buyUpgrade, hire, hireManager, launch, ship, tapKey } from '../src/game/actions.ts';
import { hitBug } from '../src/game/bugs.ts';
import { newCompany, teamSize, totalFeatures } from '../src/game/company.ts';
import { settleConflict } from '../src/game/conflicts.ts';
import { formatNumber, formatTime } from '../src/game/format.ts';
import { canRaise, nextRound, raiseRound, roundGoals } from '../src/game/funding.ts';
import { canGoPublic, goPublic } from '../src/game/ipo.ts';
import { featurePrice, hirePrice, milestoneMult } from '../src/game/prices.ts';
import { random } from '../src/game/random.ts';
import { rates } from '../src/game/rates.ts';
import { featureValue, launchReserve } from '../src/game/team.ts';
import { tick } from '../src/game/tick.ts';
import type { GameState } from '../src/game/types.ts';
import { upgradeShows } from '../src/game/upgrades.ts';

interface Player {
	name: string;
	/** Taps each second while the team is small, and later. */
	earlyTaps: number;
	lateTaps: number;
	/** Seconds between two looks at the shop. */
	thinkEvery: number;
	/** Bug hits each second. */
	swats: number;
}

const PLAYERS: Player[] = [
	{ name: 'Keen', earlyTaps: 5, lateTaps: 1.5, thinkEvery: 2, swats: 1.5 },
	{ name: 'Casual', earlyTaps: 3, lateTaps: 0.4, thinkEvery: 6, swats: 0.5 },
	{ name: 'Hands off', earlyTaps: 3, lateTaps: 0, thinkEvery: 20, swats: 0.1 },
];

const STEP = 0.25;
const LIMIT = 4 * 60 * 60;

const args = process.argv.slice(2);
const verbose = args.includes('--verbose');
const calibrate = args.includes('--calibrate');
const seed = Number(args[args.indexOf('--seed') + 1]) || 12;

for (const player of PLAYERS) {
	console.log(`\n=== ${player.name} player, first company ===`);
	const first = play(newCompany('Sim Co', seed), player);
	if (!first) continue;
	console.log(`\n=== ${player.name} player, second company ===`);
	play(first, player);
}

/** Plays one company to its IPO. Returns the company that follows. */
function play(game: GameState, player: Player): GameState | null {
	let tapBank = 0;
	let swatBank = 0;
	let thinkIn = 0;
	let nextReport = 60;
	let lastBuy = 0;
	let longestWait = { seconds: 0, at: 0 };
	let firstBugAt = 0;
	let firstConflictAt = 0;
	let buys = 0;
	const log = (text: string) => console.log(`${formatTime(game.elapsed).padStart(8)}  ${text}`);

	while (game.elapsed < LIMIT) {
		const events = tick(game, STEP);
		for (const event of events) {
			if (event.type === 'bugSpawned' && !firstBugAt) firstBugAt = game.elapsed;
			if (event.type === 'conflictStarted' && !firstConflictAt) firstConflictAt = game.elapsed;
		}

		tapBank += STEP * (teamSize(game) < 8 ? player.earlyTaps : player.lateTaps);
		while (tapBank >= 1) {
			tapKey(game);
			tapBank -= 1;
		}

		swatBank = Math.min(3, swatBank + STEP * player.swats);
		while (swatBank >= 1) {
			const bug = game.bugs.find((candidate) => candidate.age > 1.5);
			if (!bug) break;
			hitBug(game, bug.id, 'you');
			swatBank -= 1;
		}

		if (game.conflict && game.conflict.timeLeft < 38) settleConflict(game, random(game) < 0.5 ? 'mine' : 'theirs');

		thinkIn -= STEP;
		if (thinkIn <= 0) {
			thinkIn = player.thinkEvery;
			const bought = shop(game);
			if (bought.length > 0) {
				const wait = game.elapsed - lastBuy;
				if (wait > longestWait.seconds) longestWait = { seconds: wait, at: lastBuy };
				lastBuy = game.elapsed;
				buys += bought.length;
				for (const note of bought.filter((b) => b.startsWith('!'))) log(note.slice(1));
			}
		}

		if (calibrate && game.elapsed >= nextRound(game)!.targetMinute * 60) {
			const goals = (nextRound(game)?.goals ?? []).map((g) => g.kind).join(', ');
			log(`${nextRound(game)!.name} target (${goals})  ${summary(game)} | levels ${PRODUCTS.map((p) => game.products[p.id].level).join('/')} | workers ${WORKERS.map((w) => game.workers[w.id]).join('/')} | upgrades ${game.upgrades.length} | longest wait ${formatTime(longestWait.seconds)}`);
			longestWait = { seconds: 0, at: 0 };
			if (game.round === 4) return null;
			game.round += 1;
		}

		if (!calibrate && canRaise(game)) {
			const name = nextRound(game)!.name;
			if (canGoPublic(game)) {
				const done = goPublic(game)!;
				log(`IPO. Value $${formatNumber(done.result.value)}, ${done.result.newShares} shares, rank #${done.result.rank}, team ${done.result.team}, ${done.result.features} features, ${done.result.squashed} bugs.`);
				console.log(`          first bug ${formatTime(firstBugAt)}, first conflict ${formatTime(firstConflictAt)}, ${buys} buys, longest wait ${formatTime(longestWait.seconds)} at ${formatTime(longestWait.at)}`);
				return done.next;
			}
			raiseRound(game);
			log(`${name}  ${summary(game)}`);
		}

		if (verbose && game.elapsed >= nextReport) {
			nextReport += 60;
			const goals = roundGoals(game).map((g) => `${g.goal.kind} ${formatNumber(g.current)}/${formatNumber(g.target)}`);
			log(`   ${summary(game)} | ${goals.join(', ')}`);
		}
	}
	log(`STUCK before ${nextRound(game)?.name}: ${roundGoals(game).map((g) => `${g.goal.kind} ${formatNumber(g.current)}/${formatNumber(g.target)}`).join(', ')} | ${summary(game)}`);
	return null;
}

function summary(game: GameState): string {
	const now = rates(game);
	return `team ${teamSize(game)}, features ${totalFeatures(game)}, $${formatNumber(now.grossIncome)}/s, ${formatNumber(now.code)} code/s, earned $${formatNumber(game.earned)}, squashed ${game.stats.squashed}`;
}

/** One look at the shop. Returns what the robot bought. A note that starts with ! is printed. */
function shop(game: GameState): string[] {
	const bought: string[] = [];
	for (const product of PRODUCTS) {
		if (launch(game, product.id).length > 0) bought.push(`!Launched ${product.name}`);
	}
	for (const manager of MANAGER_LIST) {
		if (hireManager(game, manager.id).length > 0) bought.push(`!Hired the ${manager.title}`);
	}
	for (const upgrade of [...UPGRADES].sort((a, b) => a.cost - b.cost)) {
		if (buyUpgrade(game, upgrade.id).length > 0) bought.push(upgrade.name);
	}
	for (let i = 0; i < 40; i++) {
		const choice = nextHire(game);
		if (!choice || hire(game, choice.id, 1).length === 0) break;
		bought.push(choice.name);
	}
	for (let i = 0; i < 60; i++) {
		if (!shipBest(game)) break;
		bought.push('feature');
	}
	return bought;
}

/** The hire that pays back best, unless it is better to save for something big. */
function nextHire(game: GameState): WorkerDef | null {
	const now = rates(game);
	const wanted = [
		...UPGRADES.filter((u) => upgradeShows(game, u)).map((u) => u.cost),
		...MANAGER_LIST.filter((m) => game.round >= m.unlockRound && !(m.id in game.managers)).map((m) => m.cost),
	].sort((a, b) => a - b)[0];
	const saveFor = wanted !== undefined && wanted < now.grossIncome * 40 ? wanted : null;
	const needPeople = roundGoals(game).some((g) => g.goal.kind === 'team' && !g.done);

	const open = WORKERS.filter((w) => game.round >= w.unlockRound);
	const scored = open.map((worker) => {
		const count = game.workers[worker.id];
		const price = hirePrice(worker, count);
		const jump = (milestoneMult(count + 1) * (count + 1) - milestoneMult(count) * count) / milestoneMult(count);
		let worth = 0;
		if (worker.code) worth = (now.workerCode[worker.id] / Math.max(1, count) || worker.code) * jump;
		if (worker.incomeBonus) worth = worker.incomeBonus * jump * now.code * 0.8;
		if (worker.squash) worth = count < 2 + game.round ? now.code * 0.12 : 0;
		return { worker, price, score: worth / price };
	});
	let best = scored.sort((a, b) => b.score - a.score)[0];
	if (needPeople) {
		const cheapest = [...scored].sort((a, b) => a.price - b.price)[0];
		if (cheapest.price < game.money * 0.5) best = cheapest;
	}
	if (!best || best.price > game.money) return null;
	if (saveFor !== null && best.price > saveFor * 0.15) return null;
	return best.worker;
}

function shipBest(game: GameState): boolean {
	const reserve = launchReserve(game)?.code ?? 0;
	const goal = roundGoals(game).find((g) => g.goal.kind === 'feature' && !g.done)?.goal;
	const now = rates(game);
	const live = PRODUCTS.filter((p) => game.products[p.id].level > 0);
	// Save for a launch when it is not far away. Below that, keep improving what is live.
	const spare = reserve > 0 && game.code > reserve * 0.25 ? game.code - reserve : game.code;
	const affordable = live.filter((p) => featurePrice(p, game.products[p.id].level) <= spare);
	if (affordable.length === 0) return false;
	const wanted = goal?.kind === 'feature' ? affordable.find((p) => p.id === goal.product) : undefined;
	const best = wanted ?? affordable.reduce((a, b) => (featureValue(game, b, now) > featureValue(game, a, now) ? b : a));
	return ship(game, best.id, 1).length > 0;
}
