// Catches a config edit that would break the game or leave a player stuck. Run: npm test -w merge-conflict
// The type checker (npm run check) catches wrong names. These tests catch wrong numbers and order.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { BEATS, BUG_KINDS, COMPUTERS, CONFLICT_LIST, CONFLICT_START_ROUND, MANAGER_LIST, PRODUCTS, ROUNDS, UPGRADES, WORKERS } from '#catalog';
import { MILESTONES } from '#config/progression/pace.ts';
import { TEXT } from '#config/words/screens.ts';
import { pixelWord } from '../src/ui/art/lettering.ts';

/** The round that you play in while you work toward the goals of round number `round`. */
const before = (round: number) => ROUNDS[round - 1].name;

test('each price and output is a number that the game can use', () => {
	for (const worker of WORKERS) {
		assert.ok(worker.baseCost > 0, `${worker.name}: baseCost must be more than 0.`);
		assert.ok(worker.costGrowth > 1, `${worker.name}: costGrowth must be more than 1. It is ${worker.costGrowth}.`);
		assert.ok(worker.code || worker.squash || worker.incomeBonus, `${worker.name} does nothing: give it code, squash or incomeBonus.`);
	}
	for (const product of PRODUCTS) {
		assert.ok(product.launchCode > 0 && product.featureCode > 0, `${product.name}: each code price must be more than 0.`);
		assert.ok(product.featureGrowth > 1, `${product.name}: featureGrowth must be more than 1. It is ${product.featureGrowth}.`);
		assert.ok(product.features.length > 0 && product.reviews.length > 0, `${product.name} needs at least one feature line and one review.`);
	}
	for (const upgrade of UPGRADES) assert.ok(upgrade.cost > 0, `${upgrade.name}: cost must be more than 0.`);
	for (const bug of BUG_KINDS) assert.ok(bug.hits >= 1 && bug.weight >= 0, `${bug.name}: needs 1 hit or more, and a weight of 0 or more.`);
	assert.deepEqual(MILESTONES, [...MILESTONES].sort((a, b) => a - b), 'MILESTONES must go from small to large.');
});

test('the start of the game can be played', () => {
	assert.equal(PRODUCTS[0].unlockRound, 0, 'The first product in ids.ts must open at the start. The tutorial uses it.');
	assert.equal(WORKERS[0].unlockRound, 0, 'The first worker in ids.ts must open at the start. The tutorial uses it.');
	assert.ok(WORKERS[0].code, 'The first worker must write code.');
});

test('each goal can be met with what is open before its round', () => {
	for (const [index, round] of ROUNDS.entries()) {
		if (index === 0) continue;
		assert.ok(round.goals.length > 0, `${round.name} has no goals.`);
		for (const goal of round.goals) {
			if (goal.kind === 'feature') {
				const product = PRODUCTS.find((p) => p.id === goal.product)!;
				assert.ok(
					product.unlockRound < index,
					`${round.name} asks for features of ${product.name}, but ${product.name} is not open yet during ${before(index)}.`,
				);
			}
			if (goal.kind === 'products') {
				const open = PRODUCTS.filter((p) => p.unlockRound < index).length;
				assert.ok(goal.count <= open, `${round.name} asks for ${goal.count} products, but only ${open} are open before it.`);
			}
		}
	}
});

test('each upgrade can show up', () => {
	for (const upgrade of UPGRADES) {
		const { worker, product, round } = upgrade.needs;
		if (round !== undefined) assert.ok(round < ROUNDS.length - 1, `${upgrade.name} needs the IPO, which ends the company.`);
		if (upgrade.effect.kind === 'worker') assert.ok(!worker || worker[0] === upgrade.effect.worker, `${upgrade.name} needs one worker and boosts another.`);
		if (upgrade.effect.kind === 'product') assert.ok(!product || product[0] === upgrade.effect.product, `${upgrade.name} needs one product and boosts another.`);
	}
});

test('each unlock names a round that you play in', () => {
	for (const thing of [...WORKERS, ...PRODUCTS, ...MANAGER_LIST]) {
		const name = 'name' in thing ? thing.name : thing.title;
		assert.ok(thing.unlockRound < ROUNDS.length - 1, `${name} opens at the IPO, so nobody can get it.`);
	}
});

test('each conflict can happen, and each side does something', () => {
	assert.ok(CONFLICT_LIST.some((c) => c.round <= CONFLICT_START_ROUND), 'No conflict can happen in the round where conflicts begin.');
	for (const conflict of CONFLICT_LIST) {
		for (const id of conflict.needs ?? []) {
			const worker = WORKERS.find((w) => w.id === id)!;
			assert.ok(worker.unlockRound <= conflict.round, `Conflict "${conflict.id}" needs ${worker.plural}, who open after its round.`);
		}
		for (const person of [conflict.a, conflict.b]) {
			const worker = WORKERS.find((w) => w.cast === person);
			if (worker) assert.ok(conflict.needs?.includes(worker.id), `Conflict "${conflict.id}": add "${worker.id}" to needs, because that person is in it.`);
		}
		for (const side of [conflict.mine, conflict.theirs]) {
			const does = side.buff || side.cashSeconds || side.codeSeconds || side.spawnBugs || side.clearBugs || side.goldBug;
			assert.ok(does, `Conflict "${conflict.id}": the side "${side.line}" does nothing.`);
			if (side.buff) assert.ok(side.buff.label, `Conflict "${conflict.id}": the side "${side.line}" has a bonus with no bonusName.`);
		}
	}
});

test('each {placeholder} in a line has a number', () => {
	const lines = [
		...UPGRADES.map((u) => u.blurb),
		...MANAGER_LIST.map((m) => m.blurb),
		...PRODUCTS.map((p) => p.jobText),
		...CONFLICT_LIST.flatMap((c) => [c.mine.promise, c.theirs.promise]),
	];
	for (const line of lines) assert.doesNotMatch(line, /\{\w+\}/, `This line asks for a number that its entry does not have: "${line}"`);
});

test('each story beat has its own id', () => {
	const ids = BEATS.map((beat) => beat.id);
	assert.deepEqual(ids.filter((id, i) => ids.indexOf(id) !== i), []);
});

test('each computer has a block of colours', () => {
	const css = readFileSync(new URL('../config/look/computers.css', import.meta.url), 'utf8');
	for (const computer of COMPUTERS) assert.ok(css.includes(`[data-era='${computer.id}']`), `computers.css has no block for "${computer.id}".`);
});

test('the logo has a drawing for each letter of the game name', () => {
	for (const letter of TEXT.gameName.toUpperCase().replaceAll(' ', '')) {
		assert.ok(pixelWord(letter).path, `Add the letter "${letter}" to src/ui/art/lettering.ts.`);
	}
});
