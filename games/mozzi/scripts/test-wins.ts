/** Checks the deck of win shows: each block of four has all four, and none plays twice in a row. */
import { WIN_SHOWS, dealShow, freshDeck } from '../src/app/wins.ts';
import type { WinShow } from '../src/app/wins.ts';
import { makeRng } from '../src/core/rng.ts';

const rng = makeRng(7);
const played: WinShow[] = [];
let deck = freshDeck();
for (let i = 0; i < 4000; i++) {
	const next = dealShow(deck, rng);
	played.push(next.show);
	deck = next.deck;
}
const problems: string[] = [];
const n = WIN_SHOWS.length;
for (let i = 0; i < played.length; i += n) if (new Set(played.slice(i, i + n)).size !== n) problems.push(`wins ${i}–${i + n - 1} miss a show`);
for (let i = 1; i < played.length; i++) if (played[i] === played[i - 1]) problems.push(`win ${i} repeats the one before`);
const old = dealShow({ left: ['gone' as WinShow], last: 'bounce' }, rng);
if (!WIN_SHOWS.includes(old.show)) problems.push('a show that no longer exists was dealt');
if (problems.length) {
	console.error(problems.slice(0, 10).join('\n'));
	process.exit(1);
}
console.log(`Win shows: ${played.length} deals checked.`);
