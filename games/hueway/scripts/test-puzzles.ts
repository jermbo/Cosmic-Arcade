/**
 * Puzzle tests. Run with `npm test`.
 *
 * For many practice and daily puzzles:
 * - exactly one answer (exact solver), and the stored answer is a real one:
 *   every square used once, each line a chain of neighbors from dot to dot,
 *   no line touches itself, no line shorter than 3;
 * - the same seed always makes the same puzzle;
 * - drawing each answer line with drags solves it; hints alone solve it;
 * - a drag that crosses a line cuts it, and pulling back brings it back;
 * - Endless: clock boards grow on time; each road stop starts where the last
 *   one left, and its road runs from the left edge to the right edge;
 *   sizes follow the route, and every route ends;
 * - when the clock runs out, drawing the answer in from any board solves it;
 * - puzzle codes: a code rebuilds its board, the same board turned keeps its shape key,
 *   bad codes are refused, and the maker's check finds one, two or no answers.
 */
import { answerFrames, dragTo, dragView, emptyPaths, hintColor, isSolved, showLine, startDrag } from '../src/app/game.ts';
import type { Paths } from '../src/app/game.ts';
import { addDays, dailyPuzzle, practicePuzzle } from '../src/core/daily.ts';
import { clockBoard, clockSize, entryRow, exitRow, roadBoard } from '../src/core/endless.ts';
import { ALL_POSTCARDS, ROUTES, legOf, roadSize, routeOf, tripLength } from '../src/core/places.ts';
import { makePuzzle } from '../src/core/generate.ts';
import { isNext, neighbors } from '../src/core/grid.ts';
import { solve } from '../src/core/solve.ts';
import { checkBoard, codeOf, puzzleCode, puzzleFromCode, readCode, shapeKey, shapeOf, waysOf } from '../src/core/code.ts';
import { varietySteps } from '../src/core/variety.ts';
import type { Puzzle } from '../src/core/types.ts';
import { LEVEL_SHAPE, LEVELS, PALETTE } from '../src/core/types.ts';

const PER_LEVEL = Number(process.env.PER_LEVEL ?? 60);
const DAYS = Number(process.env.DAYS ?? 42);

let failures = 0;
const fail = (msg: string) => {
	failures++;
	if (failures < 30) console.error('FAIL', msg);
};

function checkPuzzle(p: Puzzle, endless = false) {
	const n = p.w * p.h;
	const nb = neighbors(p.w, p.h);
	if (!endless) {
		const shape = LEVEL_SHAPE[p.level];
		if (p.w !== shape.size || p.h !== shape.size) fail(`${p.id}: wrong size`);
		if (p.pairs.length < shape.colors[0] || p.pairs.length > shape.colors[1]) fail(`${p.id}: ${p.pairs.length} colors is out of range`);
	}
	if (p.pairs.length > PALETTE) fail(`${p.id}: more colors than the palette`);
	const used = new Int8Array(n).fill(-1);
	p.solution.forEach((line, k) => {
		const { a, b } = p.pairs[k];
		if (line[0] !== a || line[line.length - 1] !== b) fail(`${p.id}: line ${k} does not run dot to dot`);
		if (line.length < 3) fail(`${p.id}: line ${k} is too short`);
		line.forEach((c, i) => {
			if (used[c] >= 0) fail(`${p.id}: square ${c} used twice`);
			used[c] = k;
			if (i > 0 && !isNext(p.w, line[i - 1], c)) fail(`${p.id}: line ${k} jumps`);
		});
		const at = new Map(line.map((c, i) => [c, i]));
		for (const [c, i] of at) for (const m of nb[c]) {
			const j = at.get(m);
			if (j !== undefined && Math.abs(i - j) > 1) fail(`${p.id}: line ${k} touches itself`);
		}
	});
	if (used.some((u) => u < 0)) fail(`${p.id}: a square is empty in the answer`);
	const res = solve(p.w, p.h, p.pairs, 2, 2_000_000);
	if (res.gaveUp) fail(`${p.id}: solver gave up`);
	else if (res.count !== 1) fail(`${p.id}: ${res.count} answers`);
}

/** Draws every answer line with drags, as a player would. */
function checkDrawing(p: Puzzle) {
	let paths: Paths = emptyPaths(p);
	p.solution.forEach((line, k) => {
		let d = startDrag(p, paths, line[0]);
		if (!d || d.color !== k) return fail(`${p.id}: can't start line ${k}`);
		for (const c of line.slice(1)) d = dragTo(p, d, c);
		paths = dragView(d);
	});
	if (!isSolved(p, paths)) fail(`${p.id}: drawing the answer does not solve it`);

	// Hints alone.
	let h: Paths = emptyPaths(p);
	for (let i = 0; i <= p.pairs.length; i++) {
		const k = hintColor(p, h);
		if (k < 0) break;
		h = showLine(p, h, k);
	}
	if (!isSolved(p, h)) fail(`${p.id}: hints alone do not solve it`);

	// The answer drawn in over a half-drawn board (the first answer line, and a wrong scrawl).
	const half: Paths = emptyPaths(p);
	half[0] = p.solution[0].slice();
	if (p.pairs.length > 1) half[1] = p.solution[1].slice(0, 2);
	const frames = answerFrames(p, half);
	const last = frames.length ? frames[frames.length - 1].paths : half;
	if (!isSolved(p, last)) fail(`${p.id}: drawing the answer in does not solve it`);
	if (frames.some((f) => f.color === 0)) fail(`${p.id}: drawing the answer in redrew a right line`);
}

/** A drag across another line cuts it; pulling back before letting go restores it. */
function checkCut() {
	const p: Puzzle = {
		id: 'cut',
		seed: 0,
		level: 'easy',
		w: 3,
		h: 3,
		pairs: [
			{ a: 0, b: 2 },
			{ a: 6, b: 8 },
		],
		solution: [],
	};
	const base: Paths = [[0, 1, 2], []];
	let d = startDrag(p, base, 6)!;
	d = dragTo(p, d, 3);
	d = dragTo(p, d, 4);
	d = dragTo(p, d, 1);
	const cut = dragView(d);
	if (cut[0].length !== 0 || cut[1].join() !== '6,3,4,1') fail(`cut: got ${JSON.stringify(cut)}`);
	d = dragTo(p, d, 4);
	const back = dragView(d);
	if (back[0].join() !== '0,1,2') fail(`cut: line did not come back, got ${JSON.stringify(back)}`);
	// Another color's dot blocks the way.
	const blocked = dragTo(p, startDrag(p, base, 6)!, 7);
	const into = dragTo(p, blocked, 8);
	if (dragView(into)[1].join() !== '6,7,8') fail('cut: own dot should link');
	const wall = dragTo(p, startDrag(p, [[], []], 6)!, 3);
	if (dragTo(p, wall, 0) !== wall) fail('cut: another dot should block');
}

const start = performance.now();
let count = 0;
const timing: Record<string, number> = {};
for (const level of LEVELS) {
	const t = performance.now();
	for (let i = 0; i < PER_LEVEL; i++) {
		const p = practicePuzzle(level, i);
		checkPuzzle(p);
		checkDrawing(p);
		count++;
	}
	timing[level] = (performance.now() - t) / PER_LEVEL;
}
for (let i = 0; i < DAYS; i++) {
	const p = dailyPuzzle(addDays('2026-11-23', i));
	checkPuzzle(p);
	checkDrawing(p);
	count++;
}
const again = makePuzzle('x', 'hueway-practice-hard-3', 'hard');
if (JSON.stringify(again.pairs) !== JSON.stringify(practicePuzzle('hard', 3).pairs)) fail('same seed made a different puzzle');
checkCut();

// Endless.
for (let run = 0; run < 3; run++) {
	for (let n = 0; n < 12; n++) {
		const p = clockBoard(`t${run}`, n);
		if (p.w !== clockSize(n)) fail(`${p.id}: wrong clock size`);
		checkPuzzle(p, true);
		checkDrawing(p);
		count++;
	}
}
for (const route of ROUTES) {
	if (tripLength(route) < 50) fail(`${route.id}: a very short route`);
	if (new Set(route.places.map((pl) => pl.id)).size !== route.places.length) fail(`${route.id}: two places share an id`);
	for (const pl of route.places) if (pl.sizes[0] > pl.sizes[1] || pl.sizes[0] < 4 || pl.sizes[1] > 9) fail(`${route.id}/${pl.id}: bad sizes`);
}
if (new Set(ALL_POSTCARDS.map((c) => c.id)).size !== ALL_POSTCARDS.length) fail('two postcards share an id');
{
	const r = routeOf(0);
	const end = tripLength(r);
	if (legOf(r, 0).place !== r.places[0] || legOf(r, end - 1).place !== r.places.at(-1)) fail('legOf: wrong place');
	if (legOf(r, r.places[0].stops).place !== r.places[1]) fail('legOf: a place should start the next leg');
	if (roadSize(0, 0) !== r.places[0].sizes[0] || roadSize(0, r.places[0].stops - 1) !== r.places[0].sizes[1]) fail('roadSize: should run from the first size to the last');
}
for (let trip = 0; trip < 4; trip++) {
	let entry: number | null = null;
	// The first stops of the trip, and a stretch late in the route (big boards).
	const late = tripLength(routeOf(trip)) - 6;
	for (const n of [...Array.from({ length: 20 }, (_, i) => i), ...Array.from({ length: 6 }, (_, i) => late + i)]) {
		if (n === late) entry = null;
		const p = roadBoard(trip + 100, n, entry);
		const road = p.solution[0];
		if (p.w !== roadSize(trip + 100, n)) fail(`${p.id}: wrong road size`);
		if (road[0] % p.w !== 0) fail(`${p.id}: road does not start on the left edge`);
		if (road[road.length - 1] % p.w !== p.w - 1) fail(`${p.id}: road does not end on the right edge`);
		if (entry !== null && entryRow(p) !== entry) fail(`${p.id}: road starts in row ${entryRow(p)}, not ${entry}`);
		checkPuzzle(p, true);
		checkDrawing(p);
		entry = exitRow(p);
		count++;
	}
}

// A new place can start on a smaller board. The road must still go on from any row it left on.
for (const [t, route] of ROUTES.entries()) {
	let at = 0;
	for (const place of route.places.slice(0, -1)) {
		at += place.stops;
		const before = roadSize(t, at - 1);
		const after = roadSize(t, at);
		for (let row = 0; row < before; row++) {
			const p = roadBoard(t, at, row);
			if (p.w !== after) fail(`${p.id}: wrong size after a place`);
			if (entryRow(p) !== Math.min(row, after - 1)) fail(`${p.id}: road from row ${row} starts in row ${entryRow(p)}`);
			checkPuzzle(p, true);
			count++;
		}
	}
}

// Puzzle codes.
{
	const boards = [...LEVELS.map((l) => practicePuzzle(l, 3)), dailyPuzzle('2026-12-13'), clockBoard('code-test', 0), clockBoard('code-test', 9)];
	for (const p of boards) {
		const code = codeOf(p);
		const back = readCode(code);
		if (!back.ok) {
			fail(`${p.id}: its code ${code} does not read back (${back.why})`);
			continue;
		}
		if (back.size !== p.w || puzzleCode(back.size, back.pairs) !== code) fail(`${p.id}: code ${code} reads back as another board`);
		// Sloppy typing still reads: lower case, no dashes, O for 0.
		const sloppy = readCode(code.toLowerCase().replace(/-/g, '').replace(/0/g, 'O'));
		if (!sloppy.ok || puzzleCode(sloppy.size, sloppy.pairs) !== code) fail(`${code}: sloppy typing should still read`);
		// The answer from a code solves the board.
		const check = checkBoard(back.size, back.pairs);
		const q = puzzleFromCode(back.size, back.pairs, check);
		if (!q || !isSolved(q, q.solution)) fail(`${code}: no single answer from the code`);
		// Turned a quarter: a new code, the same shape.
		const w = p.w;
		const turned = p.pairs.map(({ a, b }) => ({ a: (a % w) * w + (w - 1 - Math.floor(a / w)), b: (b % w) * w + (w - 1 - Math.floor(b / w)) }));
		if (shapeKey(w, turned) !== shapeOf(p)) fail(`${code}: a turned board should keep its shape key`);
		count++;
	}
	for (const bad of ['', '5', '3E-0000', '5Z-00', '5E-1', '5B-ZZZZ-ZZ']) if (readCode(bad).ok) fail(`code "${bad}" should be refused`);
	// Two dots on one square.
	if (readCode(puzzleCode(5, [{ a: 1, b: 1 }])).ok) fail('a code with two dots on one square should be refused');
	// The maker's check: a board with two answers gives both, and they differ; crossed dots have none.
	const two = checkBoard(5, [{ a: 24, b: 0 }, { a: 5, b: 20 }, { a: 17, b: 8 }, { a: 7, b: 18 }]);
	if (two.count !== 2 || two.answers.length !== 2 || JSON.stringify(two.answers[0]) === JSON.stringify(two.answers[1])) fail('maker: a two-answer board should give two different answers');
	if (checkBoard(4, [{ a: 0, b: 15 }, { a: 3, b: 12 }]).count !== 0) fail('maker: crossed dots should have no answer');
	// Every way to solve: Practice Easy #7 has its answer first, then another way, and each way wins.
	{
		const p = practicePuzzle('easy', 6);
		const c = checkBoard(p.w, p.pairs);
		const ways = waysOf(c);
		if (ways.length < 2) fail(`${p.id}: should have another way to solve it`);
		if (JSON.stringify(ways[0]) !== JSON.stringify(p.solution)) fail(`${p.id}: way 1 should be the puzzle's answer`);
		if (new Set(ways.map((w) => JSON.stringify(w))).size !== ways.length) fail(`${p.id}: a way is listed twice`);
		for (const w of ways) if (!isSolved(p, w)) fail(`${p.id}: a listed way does not solve it`);
	}
	// The loose check (lines may touch themselves) finds every strict answer, and sometimes more.
	for (const l of LEVELS) {
		const p = practicePuzzle(l, 0);
		const strict = solve(p.w, p.h, p.pairs, 2);
		const loose = solve(p.w, p.h, p.pairs, 2, 2_000_000, true);
		if (loose.count < strict.count) fail(`${p.id}: the loose check found fewer answers than the strict one`);
	}
}
// The variety report runs (small), and counts sensibly.
for (const job of ['clock', 'practice', 'daily'] as const) {
	const rows = varietySteps(job, 6, '2026-12-10')
		.slice(0, 2)
		.map((s) => s.make());
	for (const r of rows) if (r.made !== (job === 'daily' ? r.made : 6) || r.shapes > r.codes || r.codes > r.made || r.top < 1) fail(`variety ${job} ${r.label}: odd counts`);
}

console.log(`Checked ${count} puzzles in ${((performance.now() - start) / 1000).toFixed(1)} s.`);
console.log('Average ms per puzzle (make + check):', Object.entries(timing).map(([l, ms]) => `${l} ${ms.toFixed(1)}`).join(', '));
if (failures) {
	console.error(`${failures} failures.`);
	process.exit(1);
}
console.log('All good.');
