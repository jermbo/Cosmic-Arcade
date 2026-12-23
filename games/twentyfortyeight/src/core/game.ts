/** A whole game: starting, moving, the special actions of each mode, undo and the end. */
import { biggest, canSlide, emptyCells, growBoard, slideBoard } from './board.ts';
import { crackIce, freezeOne } from './frost.ts';
import { modeById } from './modes.ts';
import { fillOrders, orderFor } from './orders.ts';
import { applyPower, canSwap, canUse, earnPowers, slotsFor, swapTiles } from './powers.ts';
import { Dice } from './rng.ts';
import { FOUR_CHANCE, FROST, GROW_GOALS, IN_STEP, PARTY_TILE, START_TILES, UNDOS } from './tuning.ts';
import type { Board, Dir, Game, ModeId, Moment, PowerId, Step, Tile } from './types.ts';

export const randomSeed = () => Math.floor(Math.random() * 2 ** 31);

function spawnTile(board: Board, dice: Dice, id: number): Board {
	const cell = dice.pick(emptyCells(board));
	const value = dice.next() < FOUR_CHANCE ? 4 : 2;
	return { ...board, tiles: [...board.tiles, { id, ...cell, value, wild: false, ice: 0 }] };
}

export function newGame(mode: ModeId, seed = randomSeed()): Game {
	const dice = new Dice(seed);
	let nextId = 1;
	const boards = modeById(mode).boards.map((size) => {
		let board: Board = { ...size, tiles: [] };
		for (let i = 0; i < START_TILES; i++) board = spawnTile(board, dice, nextId++);
		return board;
	});
	let orders: Game['orders'] = null;
	if (mode === 'orders') {
		const first = fillOrders([], 0, dice, nextId);
		nextId = first.nextId;
		orders = { open: first.open, filled: 0, coins: 0 };
	}
	return {
		mode,
		boards,
		score: 0,
		moves: 0,
		top: Math.max(...boards.map(biggest)),
		partied: false,
		rng: dice.state,
		nextId,
		orders,
		grow: mode === 'grow' ? { step: 0, picking: false } : null,
		frost: mode === 'frost' ? { in: FROST.every } : null,
		powers: mode === 'wild' ? { hand: [], bag: [] } : null,
		undosLeft: UNDOS,
		past: [],
	};
}

/** The history never holds more moments than there are undos left. */
const trim = (past: Moment[], undosLeft: number) => past.slice(Math.max(0, past.length - undosLeft));

/** Adds the state before a player's action to the history. */
function remember(before: Game): Moment[] {
	const { past, undosLeft, ...moment } = before;
	return trim([...past, moment], undosLeft);
}

/** Updates the biggest tile, and asks for a side when a Grow goal is reached. */
function checkGoals(game: Game): Game {
	const top = Math.max(game.top, ...game.boards.map(biggest));
	const { grow } = game;
	const reached = grow !== null && grow.step < GROW_GOALS.length && top >= GROW_GOALS[grow.step];
	return { ...game, top, grow: reached ? { ...grow, picking: true } : grow };
}

/** Slides the board (or both boards). Gives null when nothing can move that way. */
export function move(game: Game, dir: Dir): { game: Game; step: Step } | null {
	if (game.grow?.picking) return null;
	let nextId = game.nextId;
	const results = game.boards.map((board) => {
		const result = slideBoard(board, dir, nextId);
		nextId = result.nextId;
		return result;
	});
	if (!results.some((r) => r.changed)) return null;

	const dice = new Dice(game.rng);
	const joins = results.flatMap((r) => r.joins);
	const inStep = results.length > 1 && results.every((r) => r.joins.length > 0);
	const points = joins.reduce((sum, j) => sum + j.tile.value, 0) * (inStep ? IN_STEP : 1);
	const moves = game.moves + 1;

	const cracked: number[] = [];
	const spawned: number[] = [];
	let boards = results.map((r) => {
		const ice = crackIce(r.board, r.joins);
		cracked.push(...ice.cracked);
		// A board that did not move gets no new tile.
		if (!r.changed) return ice.board;
		spawned.push(nextId);
		return spawnTile(ice.board, dice, nextId++);
	});

	let { frost } = game;
	let froze: number | null = null;
	if (frost) {
		frost = { in: frost.in - 1 };
		if (frost.in <= 0) {
			const result = freezeOne(boards[0], moves, dice);
			boards = [result.board];
			froze = result.froze;
			frost = { in: FROST.every };
		}
	}

	// A join that opens the extra slot can fill it at once.
	const slots = slotsFor(Math.max(game.top, ...joins.map((j) => j.tile.value)));
	const earned = game.powers ? earnPowers(game.powers, joins, slots, dice) : null;

	const next = checkGoals({
		...game,
		boards,
		score: game.score + points,
		moves,
		rng: dice.state,
		nextId,
		frost,
		powers: earned?.powers ?? null,
		past: remember(game),
	});
	const slides = results.flatMap((r) => r.slides);
	return { game: next, step: { slides, joins, spawned, cracked, froze, gained: earned?.gained ?? [], inStep } };
}

/** Orders: sends a tile off the board. Gives null when no order asks for it. */
export function sendTile(game: Game, tile: Tile): { game: Game; coins: number } | null {
	const order = orderFor(game, tile);
	if (!game.orders || !order) return null;
	const dice = new Dice(game.rng);
	const filled = game.orders.filled + 1;
	const left = game.orders.open.filter((o) => o.id !== order.id);
	const next = fillOrders(left, filled, dice, game.nextId);
	// The new order takes the place of the old one, so the other card stays put.
	const at = game.orders.open.findIndex((o) => o.id === order.id);
	const open = [...left];
	open.splice(at, 0, ...next.open.slice(left.length));
	return {
		coins: order.coins,
		game: {
			...game,
			boards: game.boards.map((b) => ({ ...b, tiles: b.tiles.filter((t) => t.id !== tile.id) })),
			score: game.score + tile.value,
			rng: dice.state,
			nextId: next.nextId,
			orders: { open, filled, coins: game.orders.coins + order.coins },
			past: remember(game),
		},
	};
}

/** Grow: adds a row or a column on the side the player picked. */
export function pickSide(game: Game, side: Dir): Game {
	if (!game.grow?.picking) return game;
	const grown: Game = { ...game, boards: [growBoard(game.boards[0], side)], grow: { step: game.grow.step + 1, picking: false }, past: remember(game) };
	return checkGoals(grown);
}

/** Wild: uses the power in one place of the hand on a tile. A swap needs the `other` tile too. */
export function usePower(game: Game, place: number, tile: Tile, other?: Tile): { game: Game; gone: number[]; made: Tile | null } | null {
	const power = game.powers?.hand[place];
	const [board] = game.boards;
	if (!game.powers || !power || !canUse(power, board, tile)) return null;
	if (power === 'swap' && !(other && canSwap(tile, other))) return null;
	const result = power === 'swap' ? swapTiles(board, tile, other!) : applyPower(power, board, tile, game.nextId);
	const next = checkGoals({
		...game,
		boards: [result.board],
		score: game.score + result.points,
		nextId: game.nextId + 1,
		powers: { ...game.powers, hand: game.powers.hand.filter((_, i) => i !== place) },
		past: remember(game),
	});
	return { game: next, gone: result.gone, made: result.made };
}

const powerCanHelp = (game: Game, power: PowerId) => game.boards.some((b) => b.tiles.some((t) => canUse(power, b, t)));

/** True when no board can slide. A mode may still offer another way out. */
export const isJammed = (game: Game) => !game.boards.some(canSlide);

/** True when nothing at all can be done, so the game is over. */
export function isOver(game: Game): boolean {
	if (game.grow?.picking || !isJammed(game)) return false;
	if (game.orders && game.boards.some((b) => b.tiles.some((t) => orderFor(game, t)))) return false;
	return !game.powers?.hand.some((p) => powerCanHelp(game, p));
}

export const canUndo = (game: Game) => game.undosLeft > 0 && game.past.length > 0;

/** Goes back one action. The party stays seen, so it does not play twice. */
export function undo(game: Game): Game {
	if (!canUndo(game)) return game;
	const moment = game.past[game.past.length - 1];
	const undosLeft = game.undosLeft - 1;
	return { ...moment, partied: game.partied, undosLeft, past: trim(game.past.slice(0, -1), undosLeft) };
}

/** Time for the 2048 party? */
export const wantsParty = (game: Game) => !game.partied && game.top >= PARTY_TILE;
