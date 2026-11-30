// Checks the cards, the session rules, the chalkboard and saves. Runs before every build: npm test -w todays-specials
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { finishSession, freshSave, isBlankMember, makeBackup, readBackup, readSave } from '../src/core/book.ts';
import { isScrambled, scramble, writeChalk } from '../src/core/chalk.ts';
import { BOOK_HEADINGS, parseChapter, section, spans } from '../src/core/rulebook.ts';
import type { Card } from '../src/core/deck.ts';
import { RANKS, SUITS, draw, shuffled } from '../src/core/deck.ts';
import * as S from '../src/core/session.ts';
import * as T from '../src/core/tables.ts';
import { CHALK, CODE_WAIT } from '../src/data/chalk.ts';
import { WORLDS } from '../src/data/worlds.ts';

const card = (suit: Card['suit'], rank: string): Card => ({ suit, rank: RANKS.indexOf(rank as (typeof RANKS)[number]) });
const every = shuffled();

// The deck holds 52 different cards and shuffles again when it is empty.
{
	let deck = shuffled();
	assert.equal(deck.length, 52);
	const seen = new Set<string>();
	for (let i = 0; i < 52; i++) {
		const next = draw(deck);
		seen.add(next.card.suit + next.card.rank);
		deck = next.deck;
	}
	assert.equal(seen.size, 52);
	assert.equal(deck.length, 0);
	assert.equal(draw(deck).deck.length, 51, 'a new deck');
}

// Every table has 13 rows (4 for class and urgency), and every card gives text from each.
{
	for (const [id, table] of Object.entries(T.TABLES)) {
		assert.equal(table.rows.length, id === 'class' || id === 'urgency' ? 4 : 13, id);
		for (const row of table.rows) assert.ok(row.length === table.head.length && row.every((c, i) => c || table.head[i] === ''), id);
		if (id !== 'class' && id !== 'urgency') assert.deepEqual(table.rows.map((r) => r[0]), [...RANKS], `${id} is in rank order`);
	}
	for (const c of every) {
		const texts = [
			T.restaurantName(c),
			T.tagline(c),
			T.dishName(c),
			T.clientOf(c),
			T.eventOf(c),
			T.locationOf(c),
			T.reactionOf(c),
			T.classOf(c).name,
			T.personalityOf(c).name,
			T.callingOf(c).name,
			T.encounterOf(c).scene,
			T.encounterOf(c).twist,
			T.cookingOf(c).prompt,
			T.cookingOf(c).how,
			T.complicationOf(c).text,
		];
		assert.ok(texts.every((t) => typeof t === 'string' && t.length > 0));
	}
}

// Every card gives its own name, and a cook's name fits its box.
{
	for (const name of [T.cookName, T.clientName, T.placeName, T.ingredientName]) assert.equal(new Set(every.map(name)).size, 52);
	assert.ok(every.every((c) => T.encounterOf(c).ask.endsWith('?')), 'every encounter asks something');
	assert.ok(every.every((c) => T.cookName(c).length <= 24));
	assert.equal(T.cookName(card('H', 'A')), 'Pip Marlow');
	assert.equal(T.placeName(card('S', 'K')), 'Nowhere in Particular');
}

// Every location card has its own scene for the landing.
{
	assert.equal(WORLDS.length, RANKS.length);
	assert.ok(WORLDS.every((paths) => paths.length > 0));
}

// The crew holds six at most, and an empty character card is not a cook.
{
	const blank = { id: 'x', name: ' ', cls: null, personality: null, calling: null, backstory: '' };
	assert.ok(isBlankMember(blank));
	assert.ok(!isBlankMember({ ...blank, name: 'Ann' }));
	assert.ok(!isBlankMember({ ...blank, calling: card('H', 'A') }));
	const crowd = Array.from({ length: 9 }, (_, i) => ({ ...blank, id: String(i) }));
	assert.equal(readSave({ ...freshSave(), crew: crowd })!.crew.length, S.MAX_PLAYERS);
}

// The rulebook reads whole, and has every heading that the printed book asks for.
{
	const folder = new URL('../rules/', import.meta.url);
	const chapters = readdirSync(folder).map((f) => parseChapter(f.replace('.md', ''), readFileSync(new URL(f, folder), 'utf8')));
	assert.deepEqual(chapters.map((c) => c.id).sort(), Object.keys(BOOK_HEADINGS).sort());
	for (const c of chapters) {
		assert.ok(c.title && c.summary && c.order > 0, c.id);
		for (const heading of BOOK_HEADINGS[c.id]) assert.ok(section(c.blocks, heading).length, `${c.id}: ${heading}`);
		for (const b of c.blocks) {
			const lines = b.kind === 'para' ? b.lines : b.kind === 'list' ? b.items : b.kind === 'table' ? b.rows.flat() : [];
			for (const span of lines.flatMap(spans)) assert.ok(!/\*\*|\]\(/.test(span.text), `${c.id}: ${span.text}`);
		}
	}
	assert.deepEqual(spans('a **b** and _c_'), [{ text: 'a ' }, { text: 'b', bold: true }, { text: ' and ' }, { text: 'c', italic: true }]);
}

// Suits and ranks pick the right cells.
{
	assert.deepEqual(SUITS.map((s) => T.classOf(card(s, 'A')).name), ['Baker', 'Butcher', 'Barbaquere', 'Brewer']);
	assert.deepEqual(
		RANKS.map((r) => T.urgencyFlips(card('H', r))),
		[5, 5, 5, 7, 7, 7, 9, 9, 9, 11, 11, 11, 11],
	);
	assert.match(T.encounterOf(card('H', 'A')).twist, /^Smiles/);
	assert.match(T.encounterOf(card('D', 'A')).twist, /^Doesn't stop/);
	assert.match(T.encounterOf(card('S', '2')).twist, /^Open\. Loud/);
	assert.match(T.encounterOf(card('C', '2')).twist, /^The goods/);
	assert.match(T.cookingOf(card('H', 'A')).how, /^It fills/);
	assert.match(T.cookingOf(card('D', 'A')).how, /^A single piece/);
	assert.match(T.cookingOf(card('S', 'A')).how, /everywhere/);
	assert.match(T.cookingOf(card('C', 'A')).how, /thin ring/);
	assert.equal(T.dishName(card('H', 'A')), 'The Bowl That Tried');
	assert.equal(T.dishName(card('S', 'A')), 'A Study in Texture');
}

/** Plays a session up to the naming step. */
function play(players: string[], ingredients: number, id = 'a') {
	let s = S.newSession(id, players);
	assert.equal(S.startExplore(s), s, 'the job card comes first');
	for (const c of [card('H', '3'), card('D', '4'), card('C', '5'), card('S', '4')]) s = S.flipJob(s, c);
	s = S.noteJob(s, 'client', 'Mrs. Pell');
	s = S.noteJob(s, 'location', 'the Glass Marsh');
	s = S.startExplore(s);
	assert.equal(S.exploreTotal(s), 7);
	assert.equal(S.finishExplore(s), s, 'flips are left');
	assert.equal(S.takeIngredient(s, 'early'), s, 'an ingredient needs a card');
	for (let i = 0; i < 7; i++) {
		s = S.flipExplore(s, card('H', 'A'));
		assert.equal(S.flipExplore(s, card('H', '2')), s, 'answer this card first');
		assert.equal(S.finishExplore(s), s);
		s = i < ingredients ? S.takeIngredient(s, ` thing ${i + 1} `) : S.leaveIt(s);
	}
	assert.equal(S.flipExplore(s, card('H', 'A')), s, 'no flip is left');
	assert.equal(s.explore.found.length, ingredients);
	s = S.finishExplore(s);
	s = S.startCooking(s, 'screen');
	return s;
}

// One cooking card for each ingredient, one player at a time. No ingredients gives one card.
{
	assert.equal(S.cookTotal(play(['Ann'], 0)), 1);
	let s = play(['Ann', 'Ben', 'Cy'], 5);
	assert.equal(S.cookTotal(s), 5);
	const order: string[] = [];
	while (s.step === 'cook') {
		order.push(S.cookPlayer(s));
		assert.equal(S.endTurn(s), s, 'a turn needs its card');
		s = S.flipCook(s, card('H', '2'));
		assert.equal(S.flipCook(s, card('H', '3')), s, 'one card for each turn');
		s = S.endTurn(s);
	}
	assert.deepEqual(order, ['Ann', 'Ben', 'Cy', 'Ann', 'Ben']);
	assert.equal(s.step, 'present');
	assert.equal(s.cook.cards.length, 5);
	assert.equal(S.cookIngredient(s, 0), 'thing 1');
	assert.equal(S.cookIngredient(play(['Ann'], 0), 0), '');

	// The bag can be fixed in the kitchen.
	{
		let bag = play(['Ann'], 2);
		bag = { ...bag, step: 'prep' };
		bag = S.renameIngredient(S.addMissed(bag), 2, 'moon mushrooms');
		assert.deepEqual(bag.explore.found, ['thing 1', 'thing 2', 'moon mushrooms']);
		assert.deepEqual(S.dropIngredient(bag, 0).explore.found, ['thing 2', 'moon mushrooms']);
	}
	assert.equal(S.toNaming(s), s, 'the reaction comes first');
	s = S.toNaming(S.flipReaction(s, card('H', '8')));
	assert.equal(s.step, 'name');

	assert.deepEqual(S.newSession('b', ['', 'Z']).players, ['Cook 1', 'Z']);
	assert.equal(S.newSession('b', Array(9).fill('x')).players.length, S.MAX_PLAYERS);

	// Finishing: the Menu is a choice, the chalkboard always gets a line.
	const data = { ...freshSave(), session: s, restaurant: { name: 'Ember & Salt', tagline: '' } };
	const kept = finishSession(data, 'Marsh Pie', true)!;
	assert.equal(kept.data.menu.length, 1);
	assert.deepEqual(kept.dish.ingredients, ['thing 1', 'thing 2', 'thing 3', 'thing 4', 'thing 5']);
	assert.equal(kept.data.chalk.length, 1);
	assert.equal(kept.data.session, null);
	assert.match(kept.entry.text, /Marsh Pie/);
	assert.equal(finishSession(data, '', false)!.data.menu.length, 0);
	assert.equal(finishSession(data, '', false)!.dish.name, 'The Unnamed Dish');
	assert.equal(finishSession(kept.data, 'x', true), null, 'nothing to finish');

	// Saves and backups come back whole. Broken parts are dropped.
	const saved = readSave(JSON.parse(JSON.stringify(kept.data)))!;
	assert.deepEqual(saved, kept.data);
	assert.deepEqual(readSave(JSON.parse(JSON.stringify(data)))!.session, s, 'a session in progress survives');
	assert.equal(readSave({ v: 2 }), null);
	assert.equal(readSave({ v: 1, menu: [{ id: 'bad' }], session: { id: 'bad' } })!.menu.length, 0);
	const strokes = [{ tool: 'pencil' as const, color: '#000', size: 3, pts: [1, 2, 3, 4] }];
	const back = readBackup(JSON.stringify(makeBackup(kept.data, { a: strokes })));
	assert.deepEqual(back.save, kept.data);
	assert.deepEqual(back.drawings.a, strokes);
	assert.throws(() => readBackup('nope'), /could not be read/);
	assert.throws(() => readBackup('{"app":"other"}'), /not a Today's Specials/);
}

// The chalkboard fills every token, with or without names, through two full rounds.
{
	for (const named of [true, false]) {
		const history = [];
		for (let i = 1; i <= CHALK.length * 2; i++) {
			history.push({ client: named ? `Client${i}` : '', place: named ? `Place${i}` : '', dish: `Dish${i}` });
			const entry = writeChalk(history, named ? 'Salt' : '', 'today');
			assert.equal(entry.n, i);
			assert.ok(!/[{}]/.test(entry.text), entry.text);
			assert.equal(entry.text[0], entry.text[0].toUpperCase());
		}
	}
	for (const line of CHALK) assert.ok(!line.text.includes('—'), 'no dashes in the voice');
	const code = { n: 6, kind: 'code' as const, text: 'Abc xyz.', date: '' };
	assert.ok(isScrambled(code, 6) && !isScrambled(code, 6 + CODE_WAIT));
	assert.equal(scramble(code.text), 'Fgh cde.');
}

console.log('All checks pass.');
