// Kersplat: drop pieces into the well, and match 3 or more blocks of one color.
// A piece rises as one rigid shape until it touches the stack. Then the loose blocks rise to close the gaps.
//
// The bigger rules have their own files: matches.js (groups and gravity) and color-powers.js (the power-ups).

import { Game } from '../game.js';
import { SHAPES, pickShape } from '../shapes/shape-list.js';
import { GRID_SIZES, DEFAULT_LAB, colorsForTurn } from '../game-settings.js';
import { pieceSize, restingCells } from '../pieces.js';
import { pointsForStep, groupMultiplier, glintsFor, glintsForAllClear, allClearBonus } from '../scoring.js';
import { blastArea, useBlast } from '../blast.js';
import { lowestCells } from '../second-wind.js';
import { findGroups, liftLooseBlocks } from './matches.js';
import * as powers from './color-powers.js';

export const SECOND_WIND_ROWS = 4;

export class ColorsGame extends Game {
	/**
	 * @param {{ mode?: 'endless'|'timed', lab?: typeof DEFAULT_LAB, seed: number, bagSize?: number, banned?: number|null }} options
	 */
	constructor({ mode = 'endless', lab = DEFAULT_LAB, seed, bagSize, banned = null }) {
		const { grid, pieces } = { ...DEFAULT_LAB, ...lab };
		super({ size: GRID_SIZES[grid] ?? GRID_SIZES.medium, slotCount: pieces, seed, bagSize });
		this.mode = mode;
		this.banned = banned; // the index of a shape that never shows up this game, or null
		this.deck = []; // the shuffled power-ups still to draw
		this.refillTray();
	}

	get rules() {
		return 'colors';
	}

	get powerKinds() {
		return powers.POWER_KINDS;
	}

	get colors() {
		return colorsForTurn(this.mode, this.turn);
	}

	/** Blocks stack from the ceiling with no gaps, so the height is how many blocks a column has. */
	height(x) {
		let count = 0;
		for (let y = 0; y < this.rows; y++) if (this.get(x, y)) count++;
		return count;
	}

	// ---- pieces ----

	/** A new piece: a random shape with random colors. A piece is never all one color. */
	makePiece() {
		const shape = SHAPES[pickShape(this.rng(), this.banned)];
		const colors = this.mixedColors(shape.length);
		const cells = shape.map(([dx, dy], i) => ({ dx, dy, color: colors[i] }));
		return { id: this.nextId++, cells, ...pieceSize(cells) };
	}

	mixedColors(count) {
		let colors;
		do {
			colors = Array.from({ length: count }, () => this.randomColor());
		} while (colors.every((color) => color === colors[0]));
		return colors;
	}

	// ---- placing a piece ----

	/** The piece moves as one rigid shape, so it fits only if every block of the whole shape has room. */
	fits(piece, x) {
		if (!piece || x < 0 || x + piece.w > this.cols) return false;
		return this.landing(piece, x).every((rest) => rest.y < this.rows && !this.get(rest.x, rest.y));
	}

	/** True if the piece fits in some column. */
	canPlace(piece) {
		for (let x = 0; x <= this.cols - piece.w; x++) if (this.fits(piece, x)) return true;
		return false;
	}

	/** Where each cell of the piece comes to rest if dropped at column x: [{ cell, x, y }]. */
	landing(piece, x) {
		return restingCells(this, piece, x);
	}

	/** Puts a piece on the board and settles it at once. Returns the new blocks with their cells. */
	place(slot, x, piece = this.pieces[slot]) {
		const placed = this.placeRigid(slot, x, piece);
		if (placed) this.settle();
		return placed;
	}

	/**
	 * Puts a piece on the board in its rigid shape. Returns the new blocks with their cells, or null.
	 * Blocks with a gap above them stay put. The caller shows the rigid landing, then calls settle().
	 */
	placeRigid(slot, x, piece = this.pieces[slot]) {
		if (!this.fits(piece, x)) return null;
		this.pieces[slot] = null;
		return this.putBlocks(this.landing(piece, x));
	}

	/** Lifts every block with a gap above it up to the ceiling or the block above. Returns the moves. */
	settle() {
		this.tick++;
		return liftLooseBlocks(this);
	}

	// ---- clearing ----

	/** The groups of 3 or more blocks of one color that touch side to side. */
	findGroups() {
		return findGroups(this);
	}

	findClears() {
		const groups = this.findGroups();
		return groups.length || this.pendingBlast ? { groups, blast: this.pendingBlast } : null;
	}

	closeGaps() {
		return liftLooseBlocks(this);
	}

	payFor({ groups, cleared, chain, allClear }) {
		const { points, biggest } = pointsForStep(groups, cleared.length, chain);
		const mult = groupMultiplier(biggest);
		const glints = allClear ? glintsForAllClear(chain, mult) : glintsFor(chain, mult);
		this.stats.bestChain = Math.max(this.stats.bestChain, chain);
		return { points: points + allClearBonus(allClear), glints, biggest, mult };
	}

	/** Runs every chain step at once. Used by the bot and by previews. */
	resolveAll() {
		const steps = [];
		for (let chain = 1; ; chain++) {
			const step = this.resolveStep(chain);
			if (!step) break;
			steps.push(step);
		}
		return steps;
	}

	// ---- power-ups (see color-powers.js) ----

	/** True when an earned power-up acts at once, with no tap. */
	get autoPowers() {
		return this.mode === 'timed';
	}

	awardChain(chainLength, biggestGroup = 0) {
		return powers.awardChain(this, chainLength, biggestGroup);
	}

	blastArea(x, y) {
		return blastArea(this, x, y);
	}

	useBlast(x, y) {
		return useBlast(this, x, y);
	}

	usePrism(slot, color) {
		return powers.usePrism(this, slot, color);
	}

	useRemix() {
		return powers.useRemix(this);
	}

	autoPrism() {
		return powers.autoPrism(this);
	}

	bestBlastCell() {
		return powers.bestBlastCell(this);
	}

	// ---- the end of a game ----

	secondWindCells() {
		return lowestCells(this, SECOND_WIND_ROWS);
	}

	/** True when no piece fits and no Blast is left to make room. */
	get stuck() {
		return !this.hasMove() && !this.bag.includes('blast');
	}

	/** A copy to try moves on. Its random sources always give 0.5, so trying a move never uses up real ones. */
	clone() {
		const copy = Object.create(Object.getPrototypeOf(this));
		Object.assign(copy, this);
		copy.grid = this.grid.map((block) => (block ? { ...block } : null));
		copy.pieces = this.pieces.slice();
		copy.bag = this.bag.slice();
		copy.deck = this.deck.slice();
		copy.stats = { ...this.stats };
		copy.rng = () => 0.5;
		copy.rngMisc = () => 0.5;
		return copy;
	}
}
