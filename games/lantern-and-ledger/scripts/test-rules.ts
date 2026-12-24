/** Checks the rules, then lets a simple bot play many games to see if the numbers feel right. */
import assert from 'node:assert/strict';
import { HEADINGS, opposite, turned, type Heading } from '../src/core/compass.ts';
import { digDungeon, distancesFrom, neighbour } from '../src/core/dungeon.ts';
import { itemOf } from '../src/core/items.ts';
import { buyTonic, buyUpgrade, closeShop, dayRandom, gearFor, newLedger, nextCustomer, openShop, payDebt, sell, type Ledger } from '../src/core/ledger.ts';
import { act, BAG_SIZE, chanceHere, COST, feelsDraught, fightRound, FULL_HEALTH, headHome, oilHome, settleOffer, startRun, step, turn, type Run } from '../src/core/run.ts';
import { ask, meet, moodAt, show, tasteFor } from '../src/core/trade.ts';
import { UPGRADE_IDS } from '../src/core/upgrades.ts';
import { createRandom } from '../src/sculpt/random.ts';

function checkDungeons() {
	for (let seed = 1; seed <= 1500; seed++) {
		const dungeon = digDungeon(createRandom(seed), (seed % 9) + 1);
		const reached = distancesFrom(dungeon, dungeon.home);
		assert.equal(dungeon.rooms.length, 12);
		assert.equal(new Set(dungeon.rooms.map(({ x, y }) => `${x},${y}`)).size, 12, 'two rooms in one place');
		for (const room of dungeon.rooms) {
			assert.equal(reached.has(room.id), !room.isSecret, 'an open room is cut off, or a secret one is open');
			for (const heading of HEADINGS) {
				const wall = room.walls[heading];
				if (wall !== 'arch' && wall !== 'secret') continue;
				assert.equal(neighbour(dungeon, room, heading)?.walls[opposite(heading)], wall, 'an arch with no other side');
			}
			if (room.chest) assert.equal(room.walls[room.chest.side], 'solid', 'a chest in front of an opening');
			if (room.isSecret) assert.ok(room.chest);
		}
		assert.equal(dungeon.rooms.filter((room) => room.walls.includes('shrine')).length, 1);
		assert.equal(dungeon.home.foe, undefined);
		assert.ok(dungeon.rooms.filter((room) => room.foe).length >= 4, 'too few foes');
	}
}

function checkFightRules() {
	const run = startRun(createRandom(3), 1, { fullOil: 100, power: 5, tonics: 1 });
	const foe = { kind: 'hollow', health: 30, loot: 'goblet' } as const;
	run.fight = { foe: { ...foe }, fullHealth: 30, move: { kind: 'heavy', strength: 8, sign: '' }, isStaggered: false };
	fightRound(run, 'guard');
	assert.equal(run.health, FULL_HEALTH - 2, 'a guard lets a quarter through');
	assert.ok(run.fight.isStaggered);
	run.fight.move = { kind: 'hit', strength: 0, sign: '' };
	fightRound(run, 'strike');
	assert.equal(run.fight.foe.health, 20, 'a strike after a guarded heavy blow counts double');
	run.fight.move = { kind: 'heavy', strength: 8, sign: '' };
	const oil = run.oil;
	fightRound(run, 'flare');
	assert.equal(run.health, FULL_HEALTH - 2, 'a flare stops the move');
	assert.equal(run.oil, oil - COST.flare);
}

function checkOffers() {
	const run = startRun(createRandom(4), 1, { fullOil: 100, power: 5, tonics: 1 });
	run.bag = ['goblet', 'goblet', 'goblet', 'goblet', 'goblet', 'goblet'];
	run.offered = ['shield', 'casket'];
	assert.deepEqual(step(run), [], 'no walking while something waits');
	settleOffer(run, 2);
	settleOffer(run);
	assert.equal(run.bag[2], 'shield');
	assert.equal(run.bag.length, BAG_SIZE);
	assert.equal(run.offered.length, 0);
}

function checkTrade() {
	const random = createRandom(5);
	const deal = meet({ customer: 'keeper', tag: 'light' });
	show(deal, 'graveLight', random);
	assert.equal(tasteFor(deal.request, 'graveLight'), 'asked');
	assert.equal(tasteFor(deal.request, 'goblet'), 'disliked');
	assert.equal(moodAt(deal, 1), 'pleased');
	assert.equal(moodAt(deal, 999), 'insulted');
	assert.equal(ask(deal, deal.limit, random), 'sold');
	assert.equal(ask(deal, 999, random), 'refused');
	assert.ok(deal.counter! < deal.limit);
}

// --- The bot ----------------------------------------------------------------------

function face(run: Run, heading: Heading) {
	while (run.heading !== heading) turn(run, turned(run.heading, 1) === heading ? 1 : -1);
}

function botFights(run: Run, isCareful: boolean) {
	while (run.fight) {
		const { move, isStaggered } = run.fight;
		if (run.health <= 8 && run.tonics) fightRound(run, 'tonic');
		else if (isCareful && move.kind === 'heavy') fightRound(run, 'guard');
		else if (isCareful && move.kind === 'douse' && !isStaggered && run.oil > 30) fightRound(run, 'flare');
		else fightRound(run, 'strike');
	}
}

function botCrawls(run: Run, isCareful: boolean) {
	const visited = new Set([run.room.id]);
	while (!run.ending) {
		botFights(run, isCareful);
		if (run.ending) break;
		while (run.offered.length) {
			const cheapest = run.bag.reduce((best, item, place) => (itemOf(item).value < itemOf(run.bag[best]).value ? place : best), 0);
			settleOffer(run, itemOf(run.bag[cheapest]).value < itemOf(run.offered[0]).value ? cheapest : undefined);
		}
		for (const heading of HEADINGS) {
			face(run, heading);
			const chance = chanceHere(run);
			if (chance === 'chest' || (chance === 'shrine' && run.health < 14) || (chance === 'search' && feelsDraught(run))) act(run);
			if (run.ending || run.offered.length) break;
		}
		if (run.ending || run.offered.length) continue;
		if (run.oil <= oilHome(run) + COST.step * 2 + 6 || (isCareful && run.health <= 6)) return void headHome(run);
		const target = nearestUnvisited(run, visited);
		if (target === undefined) return void headHome(run);
		face(run, target);
		step(run);
		visited.add(run.room.id);
	}
}

/** The first heading on the shortest way to a room the bot has not been in. */
function nearestUnvisited(run: Run, visited: Set<number>): Heading | undefined {
	let best: { heading: Heading; far: number } | undefined;
	for (const room of run.dungeon.rooms) {
		if (visited.has(room.id)) continue;
		const distances = distancesFrom(run.dungeon, room);
		const far = distances.get(run.room.id);
		if (far === undefined || (best && best.far <= far)) continue;
		const heading = HEADINGS.find((way) => run.room.walls[way] === 'arch' && distances.get(neighbour(run.dungeon, run.room, way)!.id) === far - 1);
		if (heading !== undefined) best = { heading, far };
	}
	return best?.heading;
}

function botSells(ledger: Ledger) {
	const random = dayRandom(ledger, 3);
	do {
		const deal = meet(ledger.requests[ledger.night!.turn]);
		const rank = { asked: 3, liked: 2, neutral: 1, disliked: 0 };
		const item = [...ledger.stock].sort((a, b) => rank[tasteFor(deal.request, b)] - rank[tasteFor(deal.request, a)] || itemOf(b).value - itemOf(a).value)[0];
		if (!item) continue;
		show(deal, item, random);
		let price = 1;
		while (moodAt(deal, price + 1) === 'pleased') price++;
		const outcome = ask(deal, price, random);
		if (outcome === 'sold') sell(ledger, item, price);
		else if (outcome === 'refused' && ask(deal, deal.counter!, random) === 'sold') sell(ledger, item, deal.counter!);
	} while (nextCustomer(ledger));
	closeShop(ledger);
}

function playUntilPaid(seed: number, isCareful: boolean) {
	const ledger = newLedger(seed);
	const endings = { walked: 0, dark: 0, beaten: 0 };
	let brought = 0;
	const earned: number[] = [];
	while (!ledger.isDebtPaid && ledger.day < 60) {
		const run = startRun(dayRandom(ledger, 2), ledger.day, gearFor(ledger));
		botCrawls(run, isCareful);
		endings[run.ending!] += 1;
		brought += run.bag.length;
		openShop(ledger, run.bag, run.tonics);
		botSells(ledger);
		earned.push(ledger.lastNight!.earned);
		if (payDebt(ledger)) break;
		if (ledger.gold > 40) buyTonic(ledger);
		for (const id of UPGRADE_IDS) if (ledger.levels[id] === 0) buyUpgrade(ledger, id);
	}
	return { days: ledger.day - 1, endings, brought, earned };
}

function report(name: string, isCareful: boolean) {
	const games = Array.from({ length: 200 }, (_, seed) => playUntilPaid(seed * 31 + 7, isCareful));
	const days = games.map((game) => game.days).sort((a, b) => a - b);
	const total = days.reduce((sum, count) => sum + count, 0);
	const share = (ending: 'walked' | 'dark' | 'beaten') => Math.round((games.reduce((sum, game) => sum + game.endings[ending], 0) / total) * 100);
	const mean = (list: number[]) => Math.round(list.reduce((sum, value) => sum + value, 0) / list.length);
	console.log(`${name}: debt paid in ${days[20]} to ${days[180]} days (middle ${days[100]}). Home on foot ${share('walked')}%, in the dark ${share('dark')}%, beaten ${share('beaten')}%. ` +
		`${(games.reduce((sum, game) => sum + game.brought, 0) / total).toFixed(1)} things a day. First night ${mean(games.map((game) => game.earned[0]))} gold, third ${mean(games.map((game) => game.earned[2] ?? 0))}.`);
	return { middle: days[100], beaten: share('beaten') };
}

checkDungeons();
checkFightRules();
checkOffers();
checkTrade();
const careful = report('Careful bot', true);
const careless = report('Careless bot', false);
assert.ok(careful.middle >= 4 && careful.middle <= 9, 'the debt takes too short or too long');
assert.ok(careless.beaten > careful.beaten, 'reading the signs should pay off');
console.log('All rules hold.');
