/** A whole game: deal a board, make a swap, and get the steps the screen should show. */
import { Wave } from './blasts.ts';
import { ALL_CELLS, areNeighbors, cellAt, swapped } from './grid.ts';
import { findMatches, hasMatch, hasMove, isCombo } from './matches.ts';
import type { Match } from './matches.ts';
import { Rng } from './rng.ts';
import { CLOCK, MOON, POINTS, SIZE } from './tuning.ts';
import type { Board, Piece, Special, Step, Tally } from './types.ts';
import { CHARMS } from './types.ts';

export const MODES = ['classic', 'timed', 'zen'] as const;
export type Mode = (typeof MODES)[number];

export interface Game {
	mode: Mode;
	board: Board;
	score: number;
	moon: number;
	moonGoal: number;
	/** Free moonstones the moon has dropped. */
	moonsFilled: number;
	/** The longest chain of waves from one swap. */
	bestChain: number;
	specialsMade: number;
	/** Milliseconds on the clock. Only the timed mode counts it down. */
	timeLeft: number;
	over: boolean;
	nextId: number;
	random: number;
}

const SPECIAL_VALUE = {
	'comet-row': 'comet',
	'comet-column': 'comet',
	supernova: 'supernova',
	moonstone: 'moonstone',
} as const satisfies Record<Special, keyof typeof POINTS & keyof typeof CLOCK>;

const DEAL_TRIES = 500;

export function newGame(mode: Mode, seed: number): Game {
	const game: Game = {
		mode,
		board: [],
		score: 0,
		moon: 0,
		moonGoal: MOON.firstGoal,
		moonsFilled: 0,
		bestChain: 0,
		specialsMade: 0,
		timeLeft: CLOCK.startSeconds * 1000,
		over: false,
		nextId: 1,
		random: seed >>> 0,
	};
	return withRandom(game, (random) => {
		game.board = dealBoard(game, random);
	});
}

/** Runs `change` with the game's random generator, then keeps where it got to. */
function withRandom(game: Game, change: (random: Rng) => void): Game {
	const random = new Rng(game.random);
	change(random);
	game.random = random.state;
	return game;
}

const newPiece = (game: Game, random: Rng): Piece => ({ id: game.nextId++, charm: random.pick(CHARMS), special: null });

function dealBoard(game: Game, random: Rng): Board {
	for (;;) {
		const board: Board = ALL_CELLS.map(() => newPiece(game, random));
		for (let tries = 0; hasMatch(board) && tries < DEAL_TRIES; tries++) {
			for (const match of findMatches(board)) board[random.pick(match.cells)] = newPiece(game, random);
		}
		if (!hasMatch(board) && hasMove(board)) return board;
	}
}

/** The same pieces in new places, with no match and at least one move. */
function shuffleBoard(game: Game, random: Rng): Board {
	for (let tries = 0; tries < DEAL_TRIES; tries++) {
		const board = random.shuffle(game.board);
		if (!hasMatch(board) && hasMove(board)) return board;
	}
	return dealBoard(game, random);
}

const tallyOf = (game: Game): Tally => ({ score: game.score, moon: Math.min(game.moon, game.moonGoal), moonGoal: game.moonGoal });

/**
 * Swaps two neighbors. `to` is where the finger ended. Returns null when the swap does
 * nothing (the screen slides it back). The game that comes back is already finished
 * with every chain, so it is safe to save before the steps have been shown.
 */
export function playSwap(before: Game, from: number, to: number): { game: Game; steps: Step[] } | null {
	if (before.over || !areNeighbors(from, to)) return null;
	const combo = isCombo(before.board, from, to);
	const board = swapped(before.board, from, to);
	if (!combo && !hasMatch(board)) return null;

	const game: Game = { ...before, board };
	const steps: Step[] = [];
	withRandom(game, (random) => {
		steps.push(combo ? comboStep(game, from, to) : matchStep(game, findMatches(board, [to, from]), 1));
		steps.push(fall(game, random));
		for (let chain = 2; ; chain++) {
			const matches = findMatches(game.board);
			if (!matches.length) break;
			steps.push(matchStep(game, matches, chain), fall(game, random));
		}
		if (hasMove(game.board)) return;
		if (game.mode === 'classic') {
			game.over = true;
			return;
		}
		game.board = shuffleBoard(game, random);
		steps.push({ type: 'shuffle', board: game.board });
	});
	return { game, steps };
}

function comboStep(game: Game, from: number, to: number): Step {
	const wave = new Wave(game.board);
	wave.combine(to, from);
	return applyWave(game, wave, [], 1);
}

function matchStep(game: Game, matches: Match[], chain: number): Step {
	const wave = new Wave(game.board);
	for (const match of matches) {
		for (const cell of match.cells) wave.clear(cell, 0, match.makes ? match.at : null);
	}
	return applyWave(game, wave, matches, chain);
}

/** Takes the cleared pieces off the board, puts the new specials on it, and counts it all. */
function applyWave(game: Game, wave: Wave, matches: Match[], chain: number): Step {
	const board = [...game.board];
	for (const cell of wave.gone.keys()) board[cell] = null;

	let points = wave.gone.size * POINTS.piece * chain;
	let bonusSeconds = 0;
	const made: { piece: Piece; at: number }[] = [];
	for (const match of matches) {
		if (!match.makes) continue;
		const charm = match.makes === 'moonstone' ? null : (game.board[match.at]?.charm ?? null);
		const piece: Piece = { id: game.nextId++, charm, special: match.makes };
		board[match.at] = piece;
		made.push({ piece, at: match.at });
		points += POINTS[SPECIAL_VALUE[match.makes]] * chain;
		bonusSeconds += CLOCK[SPECIAL_VALUE[match.makes]];
	}

	game.board = board;
	game.score += points;
	game.moon += wave.gone.size;
	game.bestChain = Math.max(game.bestChain, chain);
	game.specialsMade += made.length;
	if (game.mode !== 'timed') bonusSeconds = 0;
	return { type: 'clear', board, gone: [...wave.gone.values()], made, blasts: wave.blasts, points, chain, bonusSeconds, tally: tallyOf(game) };
}

/** Pieces drop into the gaps and new ones come in at the top. A full moon adds a moonstone. */
function fall(game: Game, random: Rng): Step {
	const board: Board = Array(game.board.length).fill(null);
	const fresh: { id: number; column: number; height: number }[] = [];
	for (let column = 0; column < SIZE; column++) {
		let landing = SIZE - 1;
		for (let row = SIZE - 1; row >= 0; row--) {
			const piece = game.board[cellAt(row, column)];
			if (piece) board[cellAt(landing--, column)] = piece;
		}
		for (let height = 1; landing >= 0; height++) {
			const piece = newPiece(game, random);
			board[cellAt(landing--, column)] = piece;
			fresh.push({ id: piece.id, column, height });
		}
	}

	const moonDrop = game.moon >= game.moonGoal && fresh.length > 0;
	if (moonDrop) {
		const luckyId = random.pick(fresh).id;
		const cell = board.findIndex((piece) => piece?.id === luckyId);
		board[cell] = { id: luckyId, charm: null, special: 'moonstone' };
		game.moon -= game.moonGoal;
		game.moonGoal += MOON.goalStep;
		game.moonsFilled++;
	}
	game.board = board;
	return { type: 'fall', board, fresh, moonDrop, tally: tallyOf(game) };
}

/** Adds the bonus seconds of the steps to the clock, up to its limit. */
export const addSeconds = (timeLeft: number, seconds: number) => Math.min(CLOCK.mostSeconds * 1000, timeLeft + seconds * 1000);
