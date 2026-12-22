// Checks the rules that are at risk. Run: npm test -w merge-conflict
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CONFLICT_LIST, PRODUCTS, ROUNDS, WORKERS } from '#catalog';
import { AWAY, BUGS } from '#config/progression/pace.ts';
import { hire, launch, ship, tapKey } from '../src/game/actions.ts';
import { catchUp } from '../src/game/away.ts';
import { hitBug, spawnBug } from '../src/game/bugs.ts';
import { newCompany, SAVE_VERSION } from '../src/game/company.ts';
import { settleConflict } from '../src/game/conflicts.ts';
import { formatNumber, formatTime } from '../src/game/format.ts';
import { raiseRound } from '../src/game/funding.ts';
import { goPublic } from '../src/game/ipo.ts';
import { affordableHires, hirePrice } from '../src/game/prices.ts';
import { awayLimit, rates } from '../src/game/rates.ts';
import { readSave, writeSave } from '../src/game/save.ts';
import { tick } from '../src/game/tick.ts';

const company = () => newCompany('Blobfish Labs', 42);

/** Gives a company all that the goals of its next round ask for. */
const meetGoals = (game: ReturnType<typeof company>) => {
	for (const goal of ROUNDS[game.round + 1].goals) {
		if (goal.kind === 'earned') game.earned = goal.amount;
		if (goal.kind === 'team') game.workers.intern = goal.count;
		if (goal.kind === 'feature') game.products[goal.product].level = goal.level;
		if (goal.kind === 'products') for (const product of PRODUCTS.slice(0, goal.count)) game.products[product.id].level ||= 1;
		if (goal.kind === 'squashed') game.stats.squashed = goal.count;
		if (goal.kind === 'features') game.products[PRODUCTS[0].id].level = goal.count;
	}
};
const run = (game: ReturnType<typeof company>, seconds: number) => {
	for (let t = 0; t < seconds; t += 0.25) tick(game, 0.25);
};

test('12 taps pay for the launch of Snoozely, and then it earns', () => {
	const game = company();
	for (let i = 0; i < 12; i++) tapKey(game);
	assert.equal(launch(game, 'snoozely').length, 1);
	run(game, 10);
	assert.ok(game.money > 4);
});

test('a launch with too little code changes nothing', () => {
	const game = company();
	game.code = 11;
	assert.deepEqual(launch(game, 'snoozely'), []);
	assert.equal(game.code, 11);
	assert.deepEqual(ship(game, 'snoozely', 1), []);
});

test('the largest number of hires that money pays for does not cost more than the money', () => {
	const intern = WORKERS[0];
	for (const money of [0, 14, 15, 100, 12345, 9_876_543]) {
		const most = affordableHires(intern, 3, money);
		if (most > 0) assert.ok(hirePrice(intern, 3, most) <= money, `${most} for ${money}`);
		assert.ok(hirePrice(intern, 3, most + 1) > money, `${most + 1} for ${money}`);
	}
});

test('a developer cannot be hired before the Seed round', () => {
	const game = company();
	game.money = 1e9;
	assert.deepEqual(hire(game, 'developer', 1), []);
});

test('a live bug slows income, and a squash pays and ends the slowdown', () => {
	const game = company();
	game.products.snoozely.level = 10;
	const clear = rates(game).income;
	spawnBug(game, 'bug');
	assert.ok(rates(game).income < clear);
	const before = game.money;
	hitBug(game, game.bugs[0].id, 'you');
	assert.ok(game.money > before);
	assert.equal(rates(game).income, clear);
});

test('a big bug needs three hits', () => {
	const game = company();
	spawnBug(game, 'big');
	const id = game.bugs[0].id;
	hitBug(game, id, 'you');
	hitBug(game, id, 'you');
	assert.equal(game.bugs.length, 1);
	hitBug(game, id, 'you');
	assert.equal(game.bugs.length, 0);
});

test('bugs never take more than the limit, and none come to a team of two', () => {
	const game = company();
	game.workers.intern = 2;
	run(game, 120);
	assert.equal(game.bugs.length, 0);
	for (let i = 0; i < 20; i++) spawnBug(game, 'big');
	assert.equal(game.bugs.length, BUGS.maxAlive);
	assert.equal(rates(game).bugPenalty, BUGS.maxPenalty);
});

test('each side of each conflict does something', () => {
	for (const conflict of CONFLICT_LIST) {
		for (const side of [conflict.mine, conflict.theirs]) {
			const does = side.buff || side.cashSeconds || side.codeSeconds || side.spawnBugs || side.clearBugs || side.goldBug;
			assert.ok(does, `${conflict.id}: "${side.line}"`);
		}
		const game = company();
		game.conflict = { id: conflict.id, timeLeft: 10 };
		settleConflict(game, 'mine');
		assert.equal(game.conflict, null);
		assert.equal(game.stats.conflicts, 1);
	}
});

test('a conflict that nobody answers settles itself with no bonus', () => {
	const game = company();
	game.round = 1;
	game.conflict = { id: 'tabs', timeLeft: 0.1 };
	const events = tick(game, 0.25);
	assert.ok(events.some((e) => e.type === 'conflictSettled' && e.side === 'none'));
	assert.equal(game.buffs.length, 0);
});

test('a round cannot be raised until each goal is met', () => {
	const game = company();
	assert.deepEqual(raiseRound(game), []);
	meetGoals(game);
	assert.equal(raiseRound(game).length, 1);
	assert.equal(game.round, 1);
});

test('an IPO starts a new company with a permanent bonus', () => {
	const game = company();
	game.round = ROUNDS.length - 2;
	meetGoals(game);
	const done = goPublic(game);
	assert.ok(done);
	assert.equal(done.next.round, 0);
	assert.equal(done.next.ipos, 1);
	assert.equal(done.next.money, 0);
	assert.ok(done.next.shares > 0);
	assert.ok(rates(done.next).prestige > 1);
});

test('away time pays half the rate, up to its limit', () => {
	const game = company();
	game.products.snoozely.level = 10;
	const perSecond = rates(game).income;
	const { report } = catchUp(game, 24 * 60 * 60);
	assert.equal(report.countedSeconds, AWAY.baseSeconds);
	assert.ok(Math.abs(report.money - perSecond * AWAY.baseSeconds * AWAY.efficiency) < 1);
});

test('each IPO raises the away limit, up to the most', () => {
	assert.equal(awayLimit(0), AWAY.baseSeconds);
	assert.equal(awayLimit(1), AWAY.baseSeconds + AWAY.perIpoSeconds);
	assert.equal(awayLimit(99), AWAY.maxSeconds);
});

test('developers fix bugs that nobody else took', () => {
	const game = company();
	game.workers.developer = 50;
	spawnBug(game, 'bug');
	run(game, 30);
	assert.ok(game.stats.squashed > 0);
});

test('managers ship, hire and squash by themselves', () => {
	const game = company();
	game.round = 4;
	game.money = 1e9;
	game.code = 1e9;
	game.products.snoozely.level = 1;
	game.managers = { shipper: true, recruiter: true, exterminator: true, typist: true };
	spawnBug(game, 'bug');
	run(game, 20);
	assert.ok(game.products.snoozely.level > 1);
	assert.ok(Object.values(game.workers).some((count) => count > 0));
	assert.ok(game.stats.squashed > 0);
});

test('a save reads back, and a save of a different version does not', () => {
	const game = company();
	game.money = 77;
	const good = readSave(writeSave(game, 1000));
	assert.ok(good.ok);
	assert.equal(good.save.game.money, 77);
	const old = readSave(writeSave({ ...game, version: SAVE_VERSION + 1 }, 1000));
	assert.equal(old.ok, false);
	assert.equal(readSave('not a save').ok, false);
	assert.equal(readSave(JSON.stringify({ savedAt: 1, game: { version: SAVE_VERSION } })).ok, false);
});

test('numbers are short and readable', () => {
	assert.equal(formatNumber(999), '999');
	assert.equal(formatNumber(1000), '1K');
	assert.equal(formatNumber(1250), '1.25K');
	assert.equal(formatNumber(38_500_000), '38.5M');
	assert.equal(formatNumber(999_960), '1M');
	assert.equal(formatTime(3725), '1h 2m');
});
