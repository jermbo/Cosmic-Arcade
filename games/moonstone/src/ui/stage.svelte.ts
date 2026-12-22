/** Shows what the rules decided: moves the pieces on the screen step by step, with light and sound. */
import { tick } from 'svelte';
import { audio } from '../app/audio.ts';
import type { Game } from '../core/game.ts';
import { cellAt, columnOf, rowOf } from '../core/grid.ts';
import { SIZE } from '../core/tuning.ts';
import type { Board, Piece, Step, Tally } from '../core/types.ts';
import type { Sparks } from './sparks.ts';

const SWAP_MS = 180;
const POP_MS = 230;
/** One cell of falling. Longer falls take the square root of this many more, like real gravity. */
const FALL_MS = 290;
/** The bounce at the end of a fall may overlap the next clear. */
const FALL_WAIT = 0.74;
const SHUFFLE_MS = 650;
const MOON_WAKE_MS = 1500;
const POPUP_MS = 1100;

const CHAIN_WORDS = ['', '', 'Nice', 'Lovely', 'Stellar', 'Dazzling', 'Cosmic'];

export interface Sprite {
	id: number;
	piece: Piece;
	row: number;
	column: number;
	motion: 'slide' | 'drop';
	moveMs: number;
	leaving: 'pop' | 'gather' | null;
	/** Just made by a match: it grows in. */
	born: boolean;
	delay: number;
}

export interface Popup {
	id: number;
	word: string;
	points: string;
	row: number;
	column: number;
}

type ClearStep = Extract<Step, { type: 'clear' }>;
type FallStep = Extract<Step, { type: 'fall' }>;

const wait = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));

const spriteFor = (piece: Piece, row: number, column: number): Sprite => ({ id: piece.id, piece, row, column, motion: 'slide', moveMs: SWAP_MS, leaving: null, born: false, delay: 0 });

export class Stage {
	sprites = $state<Sprite[]>([]);
	tally = $state<Tally>({ score: 0, moon: 0, moonGoal: 1 });
	popups = $state<Popup[]>([]);
	moonAwake = $state(false);
	/** True while pieces move. No swap starts then. */
	busy = $state(false);

	sparks: Sparks | null = null;
	boardElement: HTMLElement | null = null;
	/** Runs when a clear adds time to the clock. */
	onBonusSeconds: (seconds: number) => void = () => {};
	private popupId = 0;
	private moonTimer = 0;

	constructor(game: Game) {
		this.tally = { score: game.score, moon: game.moon, moonGoal: game.moonGoal };
		this.sprites = game.board.flatMap((piece, cell) => (piece ? [spriteFor(piece, rowOf(cell), columnOf(cell))] : []));
	}

	private spriteAt(cell: number): Sprite | undefined {
		return this.sprites.find((sprite) => !sprite.leaving && cellAt(sprite.row, sprite.column) === cell);
	}

	/** Shows a good swap and everything it sets off. */
	async show(from: number, to: number, steps: Step[]) {
		this.busy = true;
		audio.play('swap');
		await this.slideSwap(from, to);
		for (const step of steps) {
			if (step.type === 'clear') await this.showClear(step);
			else if (step.type === 'fall') await this.showFall(step);
			else await this.showShuffle(step.board);
		}
		this.busy = false;
	}

	/** Shows a swap that does nothing: there, and back. */
	async refuse(from: number, to: number) {
		this.busy = true;
		audio.play('blocked');
		await this.slideSwap(from, to);
		await this.slideSwap(from, to);
		this.busy = false;
	}

	private async slideSwap(from: number, to: number) {
		const first = this.spriteAt(from);
		const second = this.spriteAt(to);
		if (!first || !second) return;
		this.slideTo(first, to, SWAP_MS);
		this.slideTo(second, from, SWAP_MS);
		await wait(SWAP_MS);
	}

	private slideTo(sprite: Sprite, cell: number, moveMs: number) {
		sprite.motion = 'slide';
		sprite.moveMs = moveMs;
		sprite.row = rowOf(cell);
		sprite.column = columnOf(cell);
	}

	private async showClear(step: ClearStep) {
		this.tally = step.tally;
		this.playClearSounds(step);
		for (const blast of step.blasts) this.sparks?.blast(blast);

		const leavers = new Map(step.gone.map((gone) => [gone.piece.id, gone]));
		for (const sprite of this.sprites) {
			const gone = leavers.get(sprite.id);
			if (!gone) continue;
			sprite.delay = gone.delay;
			sprite.leaving = gone.into === null ? 'pop' : 'gather';
			if (gone.into !== null) this.slideTo(sprite, gone.into, POP_MS);
			else this.sparks?.pop(gone.at, gone.piece.charm, gone.delay, leavers.size > 20 ? 3 : 5);
		}
		for (const { piece, at } of step.made) this.sprites.push({ ...spriteFor(piece, rowOf(at), columnOf(at)), born: true });
		this.addPopup(step);
		if (step.bonusSeconds) this.onBonusSeconds(step.bonusSeconds);

		const longestDelay = Math.max(...step.gone.map((gone) => gone.delay));
		await wait(longestDelay + POP_MS);
		this.sprites = this.sprites.filter((sprite) => !leavers.has(sprite.id));
	}

	private playClearSounds(step: ClearStep) {
		audio.match(step.chain);
		audio.buzz(step.blasts.length ? 30 : 12);
		if (step.made.length) audio.play('made', { delay: 0.12 });
		const shapes = new Set(step.blasts.map((blast) => blast.shape));
		if (shapes.has('row') || shapes.has('column')) audio.play('comet');
		if (shapes.has('burst')) audio.play('supernova');
		if (shapes.has('beams')) audio.play('moonstone');
	}

	private addPopup(step: ClearStep) {
		const center = step.made[0]?.at ?? step.gone[Math.floor(step.gone.length / 2)].at;
		this.showPopup(CHAIN_WORDS[Math.min(step.chain, CHAIN_WORDS.length - 1)], `+${step.points.toLocaleString('en')}`, center);
	}

	private showPopup(word: string, points: string, cell: number) {
		const id = ++this.popupId;
		// Kept off the edges, so the words are never cut.
		const column = Math.max(1, Math.min(SIZE - 2, columnOf(cell)));
		this.popups.push({ id, word, points, row: Math.max(1, rowOf(cell)), column });
		setTimeout(() => (this.popups = this.popups.filter((popup) => popup.id !== id)), POPUP_MS);
	}

	private async showFall(step: FallStep) {
		const known = new Set(this.sprites.map((sprite) => sprite.id));
		const freshById = new Map(step.fresh.map((fresh) => [fresh.id, fresh]));
		for (const piece of step.board) {
			const fresh = piece && freshById.get(piece.id);
			if (fresh && !known.has(fresh.id)) this.sprites.push(spriteFor(piece, -fresh.height, fresh.column));
		}
		// The new pieces must be drawn above the board once, or they would not fall from there.
		await tick();
		void this.boardElement?.offsetWidth;

		this.tally = step.tally;
		if (step.moonDrop) this.wakeMoon();
		const longest = this.dropTo(step.board);
		await wait(longest * FALL_WAIT);
	}

	/** Lets every piece fall to its cell. Returns the longest time. */
	private dropTo(board: Board): number {
		const cellById = new Map(board.map((piece, cell) => [piece!.id, cell]));
		let longest = 0;
		for (const sprite of this.sprites) {
			const cell = cellById.get(sprite.id)!;
			const drop = rowOf(cell) - sprite.row;
			sprite.born = false;
			if (drop === 0) continue;
			sprite.motion = 'drop';
			sprite.moveMs = Math.round(FALL_MS * Math.sqrt(drop));
			sprite.row = rowOf(cell);
			longest = Math.max(longest, sprite.moveMs);
		}
		return longest;
	}

	private wakeMoon() {
		audio.play('moon');
		audio.buzz(40);
		this.moonAwake = true;
		clearTimeout(this.moonTimer);
		this.moonTimer = window.setTimeout(() => (this.moonAwake = false), MOON_WAKE_MS);
	}

	private async showShuffle(board: Board) {
		this.showPopup('Fresh sky', 'No moves, so it was mixed', cellAt(3, 3));
		audio.play('shuffle');
		await wait(500);
		const known = new Map(this.sprites.map((sprite) => [sprite.id, sprite]));
		board.forEach((piece, cell) => {
			const sprite = piece && known.get(piece.id);
			if (sprite) this.slideTo(sprite, cell, SHUFFLE_MS);
		});
		await wait(SHUFFLE_MS);
		// A board that could not be mixed was dealt again: show the new pieces.
		const redealt = board.some((piece) => piece && !known.has(piece.id));
		if (redealt) this.sprites = board.flatMap((piece, cell) => (piece ? [spriteFor(piece, rowOf(cell), columnOf(cell))] : []));
	}
}
