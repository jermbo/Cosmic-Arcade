// Plays bot games in each mode and prints how long they last. Each mode runs in its own process.
// Run: npm run sim -w twentyfortyeight [-- games [mode]]
import { spawn } from 'node:child_process';
import { MODE_IDS } from '../src/core/modes.ts';
import type { ModeId } from '../src/core/types.ts';
import { playOut } from './bot.ts';

const GAMES = Number(process.argv[2] ?? 16);
/** A game that is still going after this many turns counts as "long enough". */
const MOST_TURNS = 4000;
const only = process.argv[3] as ModeId | undefined;

const middle = (list: number[]) => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)];

function report(mode: ModeId) {
	const played = Array.from({ length: GAMES }, (_, i) => playOut(mode, i * 7919 + 1, undefined, MOST_TURNS));
	const games = played.map((p) => p.game);
	const tops: Record<number, number> = {};
	for (const g of games) tops[g.top] = (tops[g.top] ?? 0) + 1;
	const extra = [
		games[0].orders && `filled ${middle(games.map((g) => g.orders!.filled))}, Coins ${middle(games.map((g) => g.orders!.coins))}`,
		games[0].grow && `grown ${middle(games.map((g) => g.grow!.step))}`,
	].filter(Boolean);
	const moves = games.map((g) => g.moves);
	const cut = played.filter((p) => p.turns >= MOST_TURNS).length;
	console.log(`${mode.padEnd(8)} moves ${Math.min(...moves)} / ${middle(moves)} / ${Math.max(...moves)} (${cut} cut)   score ${middle(games.map((g) => g.score))}   top ${JSON.stringify(tops)}   ${extra.join(' ')}`);
}

if (only) report(only);
else for (const mode of MODE_IDS) spawn(process.execPath, [import.meta.filename, String(GAMES), mode], { stdio: 'inherit' });
