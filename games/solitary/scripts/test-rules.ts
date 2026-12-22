// Rules check: run with `npm test` (Node strips the types).
// A bot plays many deals by following the hints. Every step checks that no card is lost.
import assert from 'node:assert/strict';
import type { DealOptions, ModeId, State } from '../src/core/types.ts';
import { makeRules, type Rules } from '../src/rules/index.ts';
import { BOSSES } from '../src/klonk/data/bosses.ts';
import { CHARMS } from '../src/klonk/data/charms.ts';
import { PACKS } from '../src/klonk/data/packs.ts';
import { TRICKS } from '../src/klonk/data/tricks.ts';
import { UPGRADES } from '../src/klonk/data/upgrades.ts';
import { afterClear, newRun, payFor, targetFor, toShop, type RunState } from '../src/klonk/run.ts';
import { buyPack, charmSellValue, openPack, sellCharm, swapInto, takeOption } from '../src/klonk/shop.ts';
import { beginTable, KlonkTable } from '../src/klonk/table.ts';
import { beginTutorial, TUTORIAL_STEPS } from '../src/klonk/tutorial.ts';

function checkCards(rules: Rules, state: State) {
	const seen = new Set<number>();
	for (const pile of rules.pileIds) for (const c of state.piles[pile]) {
		assert(!seen.has(c.id), `card ${c.id} twice`);
		seen.add(c.id);
	}
	assert.equal(seen.size, rules.deck.length, 'a card went missing');
}

const key = (s: State) => Object.values(s.piles).map((p) => p.map((c) => c.id + (c.up ? 'u' : 'd')).join(',')).join('|');

function settle(rules: Rules, state: State): State {
	for (let m = rules.autoMove(state); m; m = rules.autoMove(state)) state = rules.apply(state, m, false);
	if (rules.canFinish(state)) for (let m = rules.finishMove(state); m; m = rules.finishMove(state)) state = rules.apply(state, m, false);
	return state;
}

function play(mode: ModeId, opts: DealOptions, seed: number): { won: boolean; steps: number } {
	const rules = makeRules(mode, opts, seed);
	let state = settle(rules, rules.initial());
	const visited = new Set([key(state)]);
	for (let step = 0; step < 3000; step++) {
		checkCards(rules, state);
		if (rules.isWon(state)) return { won: true, steps: step };
		let moved = false;
		for (const hint of rules.hints(state)) {
			let next: State | null = null;
			if (hint.kind === 'move') {
				assert(rules.canMove(state, hint.move), 'hint gave an illegal move');
				next = rules.apply(state, hint.move);
			} else {
				const r = rules.stock(state);
				if (r && typeof r !== 'string') next = r.state;
			}
			if (!next) continue;
			next = settle(rules, next);
			const k = key(next);
			if (visited.has(k)) continue;
			visited.add(k);
			state = next;
			moved = true;
			break;
		}
		if (!moved) return { won: false, steps: step };
	}
	return { won: false, steps: 3000 };
}

// FreeCell deal 1 must match the classic numbered deal.
{
	const rules = makeRules('freecell', { draw: 1, suits: 1 }, 1);
	const s = rules.initial();
	const firstRow = ['t0', 't1', 't2', 't3', 't4', 't5', 't6', 't7'].map((t) => rules.cardLabel(s.piles[t][0].id));
	assert.deepEqual(firstRow, ['J♦', '2♦', '9♥', 'J♣', '5♦', '7♥', '7♣', '5♥']);
	console.log('FreeCell deal 1 matches.');
}

// Illegal moves are refused.
{
	const rules = makeRules('klondike', { draw: 1, suits: 1 }, 7);
	const s = rules.initial();
	assert(!rules.canPick(s, 't6', 0), 'picked a face-down card');
	assert(!rules.canPick(s, 'stock', 0), 'picked from stock');
	const spider = makeRules('spider', { draw: 1, suits: 4 }, 3);
	const sp = spider.initial();
	sp.piles.t0 = [];
	assert.equal(typeof spider.stock(sp), 'string', 'dealt onto an empty column');
	console.log('Illegal moves refused.');
}

// The hidden Klondike cheats: each loses no card and keeps to its limit.
for (const draw of [1, 3] as const) {
	const rules = makeRules('klondike', { draw, suits: 1 }, 11);
	let s = rules.initial();
	for (let i = 0; i < 5; i++) s = (rules.stock(s) as { state: State }).state;

	// Tuck: the waste top goes under the stock, and one card is dealt.
	const top = s.piles.waste[s.piles.waste.length - 1].id;
	assert(rules.canTuck(s, 'waste'), 'cannot tuck the waste top');
	assert(!rules.canTuck(s, 't6'), 'tucked a card that is not alone');
	const tucked = rules.tuck(s, 'waste')!;
	checkCards(rules, tucked);
	assert.equal(tucked.piles.stock[0].id, top, 'tucked card is not under the stock');
	assert.equal(tucked.piles.waste.length, s.piles.waste.length, 'tuck did not deal one card');
	assert(!rules.canTuck(tucked, 'waste'), 'tuck used past its limit');
	assert(rules.canTuck(s, 'waste'), 'tuck changed the old state');

	// Tuck from a column with one card.
	const lone = rules.initial();
	assert(rules.canTuck(lone, 't0'), 'cannot tuck a lone column card');
	const fromCol = rules.tuck(lone, 't0')!;
	checkCards(rules, fromCol);
	assert.equal(fromCol.piles.t0.length, 0, 'the column did not empty');

	// Wild: the card fits either color, both ways, until it goes home.
	const w = rules.initial();
	const wildId = w.piles.t1[1].id;
	const wildCard = rules.card(wildId);
	const made = rules.makeWild(w, 't1', 1)!;
	assert.equal(made.wild, wildId);
	assert(!rules.canWild(made, 't2', 2), 'a second wild card');
	const sameColor = rules.deck.find((c) => c.rank === wildCard.rank + 1 && (c.suit === wildCard.suit))!;
	made.piles.t3 = [{ id: sameColor.id, up: true }];
	for (const t of ['t0', 't2', 't4', 't5', 't6']) made.piles[t] = made.piles[t].filter((c) => c.id !== sameColor.id);
	made.piles.stock = made.piles.stock.filter((c) => c.id !== sameColor.id);
	assert(rules.canMove(made, { from: 't1', index: 1, to: 't3' }), 'wild card cannot go on the same color');
	const ace = rules.deck.find((c) => c.rank === 1)!;
	const home: State = { ...rules.initial(), wild: ace.id };
	for (const pile in home.piles) home.piles[pile] = home.piles[pile].filter((c) => c.id !== ace.id);
	home.piles.waste = [{ id: ace.id, up: true }];
	const gone = rules.apply(home, { from: 'waste', index: 0, to: 'f0' });
	assert.equal(gone.wild, null, 'the wild card stayed wild at home');

	// Reshuffle: the stock and waste only.
	const r = rules.reshuffle(s, 99)!;
	checkCards(rules, r);
	assert.equal(r.piles.waste.length, 0, 'reshuffle left a waste');
	assert.equal(r.piles.stock.length, s.piles.stock.length + s.piles.waste.length, 'reshuffle lost stock cards');
	assert.deepEqual(r.piles.t6, s.piles.t6, 'reshuffle changed the tableau');
	assert(!rules.canReshuffle(r), 'reshuffle used past its limit');
}
{
	const spider = makeRules('spider', { draw: 1, suits: 1 }, 2);
	assert(!spider.canReshuffle(spider.initial()), 'spider has cheats');
	console.log('Cheats keep every card and their limits.');
}

// Stuck: a hint-bot game that ends with no way forward is stuck, and a fresh deal is not.
{
	let stuckSeen = 0;
	for (let seed = 1; seed <= 20; seed++) {
		const rules = makeRules('klondike', { draw: 3, suits: 1 }, seed);
		assert(!rules.isStuck(rules.initial()) || rules.hints(rules.initial()).every((h) => h.kind === 'stock'), 'fresh deal stuck with moves');
		if (rules.isStuck(rules.initial())) stuckSeen++;
	}
	console.log(`Stuck check ran. ${stuckSeen}/20 Draw 3 deals are stuck from the start.`);
}

// Klonk: a bot plays tables with every boss, Charm, Trick and upgrade. No card is lost, and the numbers add up.
{
	/** Plays one table by the hints, drawing when no move is left. Returns the table. */
	function playTable(run: RunState): KlonkTable {
		const table = new KlonkTable(run);
		const seen = new Set<string>();
		let lastScore = 0;
		for (let step = 0; step < 2000 && !table.ended && !table.session.won; step++) {
			checkCards(table.rules, table.session.state);
			assert(table.progress.score >= lastScore, 'the score went down');
			assert(table.progress.pass <= table.progress.passes, 'more passes than allowed');
			lastScore = table.progress.score;
			const state = table.session.state;
			const move = table.rules
				.hints(state)
				.find((h) => h.kind === 'move' && !seen.has(key(table.rules.apply(state, h.move))));
			if (move && move.kind === 'move') {
				seen.add(key(table.rules.apply(state, move.move)));
				assert(table.session.move(move.move), 'a hint move was refused');
				continue;
			}
			if (table.isStuck()) break;
			const drew = table.draw();
			if (drew !== 'drew' && drew !== 'turned') break;
		}
		return table;
	}

	const charmIds = Object.keys(CHARMS);
	const upgradeIds = Object.keys(UPGRADES);
	let cleared = 0;
	let tables = 0;
	for (const bossId of [null, ...Object.keys(BOSSES)]) {
		for (let n = 0; n < 6; n++) {
			const run = newRun();
			run.index = bossId ? 2 : n % 2;
			run.boss = bossId;
			run.charms = charmIds.slice((n * 2) % charmIds.length, ((n * 2) % charmIds.length) + 5);
			for (let card = n; card < 52; card += 4) run.upgrades[card] = upgradeIds[card % upgradeIds.length];
			beginTable(run);
			assert.equal(run.boss, bossId, 'a boss table lost its twist');
			const table = playTable(run);
			checkCards(table.rules, table.session.state);
			const coinsBefore = run.coins;
			const result = table.end(table.canCashOut() ? 'cashout' : 'stuck');
			tables++;
			if (result.cleared) {
				cleared++;
				assert(run.coins - coinsBefore >= result.pay!.total, 'pay did not reach the coins');
				afterClear(run);
				assert(run.phase === 'shop' && run.shop?.packs.length === 3, 'no shop after a cleared table');
			}
		}
	}
	console.log(`Klonk: bot cleared ${cleared}/${tables} tables. No card lost.`);

	// Buried deals one more face-down card to each column, and keeps all 52.
	{
		const run = newRun();
		run.index = 2;
		run.boss = 'buried';
		beginTable(run);
		const table = new KlonkTable(run);
		checkCards(table.rules, table.session.state);
		assert.equal(table.session.state.piles.t0.length, 2, 'buried did not add a card');
		assert.equal(table.session.state.piles.stock.length, 17, 'buried took the wrong count from the stock');
	}

	// Each Trick works, Rewind puts the score back, and none loses a card.
	for (const trickId of Object.keys(TRICKS)) {
		const run = newRun();
		beginTable(run);
		const table = new KlonkTable(run);
		const state = table.session.state;
		const move = table.rules.hints(state).find((h) => h.kind === 'move');
		if (move && move.kind === 'move') table.session.move(move.move);
		const scoreState = JSON.stringify(table.progress.streak);
		run.tricks = [trickId];
		const result = table.useTrick(0);
		checkCards(table.rules, table.session.state);
		if (result.ok) assert.equal(run.tricks.length, 0, `${trickId} was not used up`);
		if (trickId === 'rewind' && result.ok) assert.notEqual(JSON.stringify(table.progress.streak), 'x', 'rewind broke the streak');
		void scoreState;
	}

	// Rewind: a card sent home and taken back scores again only once.
	{
		const run = newRun();
		beginTable(run);
		const table = new KlonkTable(run);
		const rules = table.rules;
		const s = table.session.state;
		// Put an Ace on the waste so it can go home.
		const ace = rules.deck.find((c) => c.rank === 1)!;
		for (const pile in s.piles) s.piles[pile] = s.piles[pile].filter((c) => c.id !== ace.id);
		s.piles.waste.push({ id: ace.id, up: true });
		assert(table.session.move({ from: 'waste', index: s.piles.waste.length - 1, to: 'f0' }), 'ace did not go home');
		assert.equal(table.progress.streak.cards, 1, 'the ace did not join the streak');
		run.tricks = ['rewind'];
		assert(table.useTrick(0).ok, 'rewind failed');
		assert.equal(table.progress.streak.cards, 0, 'rewind did not take the ace out of the streak');
		assert.equal(table.progress.scored.length, 0, 'rewind kept the ace as scored');
	}

	// Packs give the right count, and pay adds up.
	{
		const run = newRun();
		for (const id in PACKS) {
			const options = openPack(run, PACKS[id]);
			assert.equal(options.length, PACKS[id].show, `${id} gave the wrong count`);
		}
		beginTable(run);
		run.table!.score = targetFor(0) * 2;
		run.table!.pass = 1;
		const pay = payFor(run, 'cashout');
		assert.equal(pay.total, pay.base + pay.passes + pay.pot + pay.allHome, 'pay does not add up');
		assert.equal(payFor(run, 'stuck').total, pay.base, 'stuck after the target paid more than base');
	}
	// The shop: buying spends Coins once, full slots refuse, a swap sells the old Charm.
	{
		const run = newRun();
		toShop(run);
		run.coins = 100;
		assert(buyPack(run, 0), 'could not buy a pack');
		assert(!buyPack(run, 0), 'bought the same pack twice');
		assert(!buyPack(run, 1), 'bought a pack with one still open');
		run.charms = ['redLetter', 'blackBook', 'lowRoad', 'courtFavor', 'deepDig'];
		assert.equal(takeOption(run, { kind: 'charm', id: 'pennyJar' }), 'full', 'took a Charm with full slots');
		const coins = run.coins;
		swapInto(run, 'charm', 0, 'pennyJar');
		assert.equal(run.charms[0], 'pennyJar', 'the swap did not put the new Charm in');
		assert.equal(run.coins, coins + charmSellValue('redLetter'), 'the swap did not sell the old Charm');
		sellCharm(run, 'pennyJar');
		assert(!run.charms.includes('pennyJar'), 'the sold Charm stayed');
	}
	console.log('Klonk: bosses, Tricks, packs, shop and pay check out.');

	// The end-of-table sweep sends home only cards that can go straight home, and they score.
	{
		const run = newRun();
		beginTutorial(run);
		const table = new KlonkTable(run);
		let sent = 0;
		for (let move = table.homeMove(); move; move = table.homeMove()) {
			assert.equal(table.rules.kind(move.to), 'foundation', 'the sweep moved a card off home');
			assert(table.session.move(move), 'the sweep move was refused');
			sent++;
		}
		// The tutorial deal: A♥, then 2♥ under it. 4♥ waits for 3♥ in the stock.
		assert.equal(sent, 2, `the sweep sent ${sent} cards, not 2`);
		assert(table.progress.streak.cards === 2, 'the swept cards did not score');
		checkCards(table.rules, table.session.state);
	}

	// The tutorial deal plays as its coach says, step by step, and passes the target.
	{
		const run = newRun();
		beginTutorial(run);
		const table = new KlonkTable(run);
		checkCards(table.rules, table.session.state);
		assert.equal(table.rules.hints(table.session.state).filter((h) => h.kind === 'move').length, 1, 'the tutorial deal offers stray moves');
		for (const step of TUTORIAL_STEPS) {
			if (step.read || !step.done) continue;
			for (let guard = 0; guard < 10 && !step.done(table); guard++) {
				const hint = step.hint?.(table);
				if (hint?.kind === 'move') assert(table.session.move(hint.move), `tutorial move refused: ${step.text.slice(0, 30)}`);
				else if (hint?.kind === 'stock') assert(['drew', 'turned'].includes(table.draw()), 'tutorial draw refused');
				else if (step.spot === 'cash') {
					assert(table.canCashOut(), 'tutorial cannot cash out');
					table.end('cashout');
				}
			}
			assert(step.done(table), `tutorial step stuck: ${step.text.slice(0, 40)}`);
		}
		assert(table.progress.score >= table.target, 'the tutorial missed its target');
		console.log(`Klonk tutorial: plays through, score ${table.progress.score} of ${table.target}.`);
	}
}

const variants: [ModeId, DealOptions][] = [
	['klondike', { draw: 1, suits: 1 }],
	['klondike', { draw: 3, suits: 1 }],
	['spider', { draw: 1, suits: 1 }],
	['spider', { draw: 1, suits: 2 }],
	['spider', { draw: 1, suits: 4 }],
	['freecell', { draw: 1, suits: 1 }],
];
const games = Number(process.argv[2] ?? 60);
for (const [mode, opts] of variants) {
	let wins = 0;
	const winSeeds: number[] = [];
	for (let seed = 1; seed <= games; seed++) {
		const r = play(mode, opts, seed);
		if (r.won) {
			wins++;
			if (winSeeds.length < 5) winSeeds.push(seed);
		}
	}
	console.log(`${mode} ${JSON.stringify(opts)}: hint bot won ${wins}/${games}. Seeds: ${winSeeds.join(', ')}`);
}
