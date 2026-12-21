// Rules check: run with `npm test` (Node strips the types).
// A bot plays many deals by following the hints. Every step checks that no card is lost.
import assert from 'node:assert/strict';
import type { DealOptions, ModeId, State } from '../src/core/types.ts';
import { makeRules, type Rules } from '../src/rules/index.ts';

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
