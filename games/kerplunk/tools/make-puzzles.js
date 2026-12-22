// Makes the puzzles of Kerblam and writes src/js/rules/lines/puzzle-list.js. Run: node tools/make-puzzles.js
//
// It works backward from an empty board: it puts full lines back, then takes a piece out, again and again.
// So every puzzle has a solution. Then it plays every possible game of the puzzle, to find the best score
// (3 stars) and how many ways there are to solve it (how hard it is).
//
// While it makes a puzzle, a board is a BigInt with one bit for each cell: bit = row * 8 + column.
// While it plays one, a board is two whole numbers (top 4 rows, bottom 4 rows), which is much faster.
// Each level runs in its own workers, side by side.

import { writeFileSync } from 'node:fs';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { LINES_SHAPES } from '../src/js/rules/lines/lines-shapes.js';
import { COMBO_TRIES } from '../src/js/rules/lines/lines-board.js';
import { pointsForLines, comboMultiplier, PLACED_BLOCK_POINTS } from '../src/js/rules/line-scoring.js';
import { makeRng } from '../src/js/rules/random.js';

const SIZE = 8;
const TRAY = 3;
const SEED = 20261222;
const MOST_BOARDS = 60_000; // a puzzle that needs more boards than this to check is dropped
/** How many puzzles have this many pieces, in the order of the list. More candidates give a better choice, and take longer. */
const LEVELS = [
	{ pieces: 1, count: 1, workers: 1, candidates: 20 },
	{ pieces: 2, count: 4, workers: 1, candidates: 40 },
	{ pieces: 3, count: 7, workers: 1, candidates: 40 },
	{ pieces: 4, count: 8, workers: 1, candidates: 40 },
	{ pieces: 5, count: 6, workers: 2, candidates: 16 },
	{ pieces: 6, count: 4, workers: 3, candidates: 6 },
];

const random = makeRng(SEED + (workerData?.seed ?? 0));
const pick = (list) => list[Math.floor(random() * list.length)];
const bit = (x, y) => 1n << BigInt(y * SIZE + x);
const steps = [...Array(SIZE).keys()];
const LINES = [...steps.map((y) => steps.reduce((line, x) => line | bit(x, y), 0n)), ...steps.map((x) => steps.reduce((line, y) => line | bit(x, y), 0n))];

function countBits(board) {
	let count = 0;
	for (let left = board; left; left &= left - 1n) count++;
	return count;
}

/** The two halves of a board, as whole numbers. */
const halves = (board) => [Number(board & 0xffffffffn) | 0, Number(board >> 32n) | 0];
const LINE_HALVES = LINES.map(halves);

function makeSpot(x, y, cells) {
	const mask = cells.reduce((sum, [dx, dy]) => sum | bit(x + dx, y + dy), 0n);
	return { x, y, mask, halves: halves(mask) };
}

const SHAPES = LINES_SHAPES.shapes.map(({ cells }) => {
	const width = Math.max(...cells.map(([dx]) => dx)) + 1;
	const height = Math.max(...cells.map(([, dy]) => dy)) + 1;
	const spots = [];
	for (let y = 0; y <= SIZE - height; y++) {
		for (let x = 0; x <= SIZE - width; x++) spots.push(makeSpot(x, y, cells));
	}
	const rows = Array.from({ length: height }, (_, dy) => Array.from({ length: width }, (_, dx) => (cells.some((cell) => cell[0] === dx && cell[1] === dy) ? '#' : '.')).join(''));
	return { art: rows.join('/'), size: cells.length, spots };
});

const fullLines = (board) => LINES.filter((line) => (board & line) === line);

// ---- making a puzzle backward ----

/** Goes one piece back in time. Returns { board, shape } or null when this try does not work. */
function stepBack(board, mustClear) {
	const emptyLines = LINES.filter((line) => !(board & line));
	const clears = mustClear || random() < 0.45;
	const lines = [];
	if (clears) {
		const count = pick([1, 1, 2, 2, 3]);
		for (let i = 0; i < count && emptyLines.length; i++) lines.push(pick(emptyLines));
	}
	if (mustClear && !lines.length) return null;
	const filled = lines.reduce((sum, line) => sum | line, board);
	const shape = pick(SHAPES);
	const spots = shape.spots.filter(({ mask }) => (filled & mask) === mask && lines.every((line) => line & mask));
	if (!spots.length) return null;
	const before = filled & ~pick(spots).mask;
	return fullLines(before).length || !before ? null : { board: before, shape };
}

function makeCandidate(pieceCount) {
	let board = 0n;
	const shapes = [];
	for (let tries = 0; shapes.length < pieceCount; tries++) {
		if (tries > 300) return null;
		const back = stepBack(board, !shapes.length);
		if (!back) continue;
		board = back.board;
		shapes.unshift(back.shape);
	}
	const count = countBits(board);
	return count < 5 || count > 40 ? null : { board, shapes: shuffleTrays(shapes) };
}

/** The order inside one tray gives no hint. */
function shuffleTrays(shapes) {
	const shuffled = [];
	for (let start = 0; start < shapes.length; start += TRAY) {
		const tray = shapes.slice(start, start + TRAY);
		while (tray.length) shuffled.push(tray.splice(Math.floor(random() * tray.length), 1)[0]);
	}
	return shuffled;
}

// ---- playing every game of a puzzle ----

/** How many bits are on in each number from 0 to 255. */
const BITS = Array.from({ length: 256 }, (_, value) => countBits(BigInt(value)));
const COLUMN_BITS = 0x01010101;
const rowOf = (top, bottom, y) => (y < 4 ? top >>> (y * 8) : bottom >>> ((y - 4) * 8)) & 255;

function countInColumn(top, bottom, x) {
	let count = 0;
	for (let y = 0; y < SIZE; y++) count += (rowOf(top, bottom, y) >> x) & 1;
	return count;
}

/** True when the blocks that are left can still fill a line through every block on the board. */
function canStillClear(top, bottom, blocksLeft) {
	let needsColumn = 0; // the columns with a block whose row can not be filled any more
	for (let y = 0; y < SIZE; y++) {
		const row = rowOf(top, bottom, y);
		if (SIZE - BITS[row] > blocksLeft) needsColumn |= row;
	}
	for (let x = 0; x < SIZE; x++) {
		if ((needsColumn >> x) & 1 && SIZE - countInColumn(top, bottom, x) > blocksLeft) return false;
	}
	return true;
}

/** Returns { best, worst, ways, moves } or null when it takes too long. moves is one of the best solutions. */
function solve({ board, shapes }) {
	const known = new Map();
	const allUsed = (1 << shapes.length) - 1;

	function play(top, bottom, used, combo, tries) {
		if (!top && !bottom) return { best: 0, worst: 0, ways: 1, moves: [] };
		if (used === allUsed) return null;
		const key = `${top}|${bottom}|${used}|${combo}|${tries}`;
		if (known.has(key)) return known.get(key);
		if (known.size > MOST_BOARDS) throw new RangeError('too many boards');
		let trayStart = 0;
		while (shapes.slice(trayStart, trayStart + TRAY).every((_, i) => used & (1 << (trayStart + i)))) trayStart += TRAY;
		const blocksLeft = shapes.reduce((sum, shape, i) => (used & (1 << i) ? sum : sum + shape.size), 0);
		let result = null;
		for (let i = trayStart; i < Math.min(trayStart + TRAY, shapes.length); i++) {
			if (used & (1 << i)) continue;
			const shape = shapes[i];
			for (const { x, y, halves: [spotTop, spotBottom] } of shape.spots) {
				if (top & spotTop || bottom & spotBottom) continue;
				const placedTop = top | spotTop;
				const placedBottom = bottom | spotBottom;
				let afterTop = placedTop;
				let afterBottom = placedBottom;
				let lineCount = 0;
				for (const [lineTop, lineBottom] of LINE_HALVES) {
					if ((placedTop & lineTop) !== lineTop || (placedBottom & lineBottom) !== lineBottom) continue;
					lineCount++;
					afterTop &= ~lineTop;
					afterBottom &= ~lineBottom;
				}
				if (!canStillClear(afterTop, afterBottom, blocksLeft - shape.size)) continue;
				const nextCombo = lineCount ? combo + 1 : tries <= 1 ? 0 : combo;
				const nextTries = lineCount ? COMBO_TRIES : Math.max(0, tries - 1);
				const rest = play(afterTop, afterBottom, used | (1 << i), nextCombo, nextTries);
				if (!rest) continue;
				const points = shape.size * PLACED_BLOCK_POINTS + pointsForLines(lineCount) * (lineCount ? comboMultiplier(nextCombo) : 1);
				result ??= { best: -1, worst: Infinity, ways: 0, moves: [] };
				result.ways += rest.ways;
				result.worst = Math.min(result.worst, points + rest.worst);
				if (points + rest.best > result.best) {
					result.best = points + rest.best;
					result.moves = [[i, x, y], ...rest.moves];
				}
			}
		}
		known.set(key, result);
		return result;
	}

	try {
		return play(...halves(board), 0, 0, 0);
	} catch (error) {
		if (error instanceof RangeError) return null;
		throw error;
	}
}

// ---- the list ----

/** Makes some candidates with this many pieces. This part runs in a worker. */
function makeCandidates({ pieces, candidates }) {
	const made = [];
	while (made.length < candidates) {
		const candidate = makeCandidate(pieces);
		const solved = candidate && solve(candidate);
		if (!solved) continue;
		// A short solution leaves pieces over, so the puzzle is not what it says.
		if (solved.moves.length < pieces) continue;
		// With more pieces, a better and a worse way to solve it make the stars worth it.
		if (pieces > 2 && solved.best === solved.worst) continue;
		const { best, worst, ways, moves } = solved;
		made.push({ board: boardRows(candidate.board), pieces: candidate.shapes.map((shape) => shape.art), best, worst, ways, moves });
	}
	return made;
}

function runWorker(level, seed) {
	return new Promise((resolve, reject) => {
		new Worker(new URL(import.meta.url), { workerData: { level, seed } }).on('message', resolve).on('error', reject);
	});
}

/** The puzzles of one level, from easy (many ways to solve it) to hard (few ways). */
async function makeLevel(level) {
	const seeds = Array.from({ length: level.workers }, (_, i) => level.pieces * 100 + i);
	const made = (await Promise.all(seeds.map((seed) => runWorker(level, seed)))).flat();
	made.sort((a, b) => b.ways - a.ways);
	console.log(`${level.pieces} pieces: ${made.length} candidates, ways to solve ${made[0].ways} to ${made[made.length - 1].ways}`);
	// Takes them evenly from the harder part of the list.
	const hard = made.slice(Math.floor(made.length * 0.35));
	return Array.from({ length: level.count }, (_, i) => hard[Math.floor(((i + 0.5) / level.count) * hard.length)]);
}

const boardRows = (board) => steps.map((y) => steps.map((x) => (board & bit(x, y) ? '#' : '.')).join(''));

const HEADER = `// The puzzles of Kerblam, from easy to hard. Made by tools/make-puzzles.js: change that file, not this one.
// board: '#' is a block. pieces: the rows of a shape, split by '/'. The tray gets 3 at a time.
// threeStars is the best score there is. solution: [piece number, column, row] of one way to get it (for the test).
`;

async function writePuzzles() {
	const made = (await Promise.all(LEVELS.map(makeLevel))).flat();
	const puzzles = made.map(({ board, pieces, best, worst, moves }) => ({ board, pieces, twoStars: Math.ceil((best + worst) / 2), threeStars: best, solution: moves }));
	const list = puzzles.map((puzzle) => `\t${JSON.stringify(puzzle)},`).join('\n');
	writeFileSync(new URL('../src/js/rules/lines/puzzle-list.js', import.meta.url), `${HEADER}\nexport const PUZZLES = [\n${list}\n];\n`);
	console.log(`Wrote ${puzzles.length} puzzles.`);
}

if (isMainThread) await writePuzzles();
else parentPort.postMessage(makeCandidates(workerData.level));
