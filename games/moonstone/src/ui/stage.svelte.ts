/** Shows what the rules decided: moves the pieces on the screen step by step, with light and sound. */
import { tick } from 'svelte';
import type { StoneHit } from '../app/audio.ts';
import { audio } from '../app/audio.ts';
import type { Game } from '../core/game.ts';
import { cellAt, columnOf, rowOf } from '../core/grid.ts';
import { SIZE } from '../core/tuning.ts';
import type { Board, Piece, Step, Tally } from '../core/types.ts';
import { motionNumbers } from '../feel/feel.svelte.ts';
import { flood, tremble } from '../feel/temple.svelte.ts';
import type { Sparks } from './sparks.ts';

/** Where in a clear the stone breaks, in ms. style.css (leave-crack) and sparks.ts wait as long. */
const BREAK_MS = 90;
const SHUFFLE_MS = 650;
const MOON_GLOW_MS = 2600;
const POPUP_MS = 1100;
/** The points get bigger with each wave of a chain, up to this wave. */
const BIGGEST_CHAIN = 7;
/** From this wave on, a chain shakes dust from the walls. */
const DUST_FROM_WAVE = 4;
/** A clear of more pieces than this throws less light from each one. */
const BIG_CLEAR = 20;
/** A board shake: how long, and which way it goes, as shares of its strength. */
const SHAKE_MS = 230;
const SHAKE_PATH = [[0, 0], [0.5, 1], [-0.6, -0.5], [0.3, 0.3], [0, 0]];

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
	/** The stone the player moves: it can rise over the others on the way. */
	lifted: boolean;
	delay: number;
}

export interface Popup {
	id: number;
	text: string;
	/** 1 is normal. */
	size: number;
	row: number;
	column: number;
}

type ClearStep = Extract<Step, { type: 'clear' }>;
type FallStep = Extract<Step, { type: 'fall' }>;

const wait = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));

const spriteFor = (piece: Piece, row: number, column: number): Sprite => ({ id: piece.id, piece, row, column, motion: 'slide', moveMs: 0, leaving: null, born: false, lifted: false, delay: 0 });

export class Stage {
	sprites = $state<Sprite[]>([]);
	tally = $state<Tally>({ score: 0, moon: 0, moonGoal: 1 });
	popups = $state<Popup[]>([]);
	moonGlows = $state(false);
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

	/** How full the moon looks: from 0 to 1. */
	get moonlight() {
		return this.moonGlows ? 1 : Math.min(1, this.tally.moon / this.tally.moonGoal);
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
		const { swapMs } = motionNumbers();
		first.lifted = true;
		this.slideTo(first, to, swapMs);
		this.slideTo(second, from, swapMs);
		await wait(swapMs);
		first.lifted = false;
	}

	private slideTo(sprite: Sprite, cell: number, moveMs: number) {
		sprite.motion = 'slide';
		sprite.delay = 0;
		sprite.moveMs = moveMs;
		sprite.row = rowOf(cell);
		sprite.column = columnOf(cell);
	}

	private async showClear(step: ClearStep) {
		const { times, clear, clearMs, twinkles, blastShake, holdMs } = motionNumbers();
		const isBig = step.blasts.length > 0;
		if (isBig && holdMs) await this.holdBreath(holdMs);
		if (isBig || step.chain >= DUST_FROM_WAVE) tremble();
		this.tally = step.tally;
		this.playClearSounds(step, times);
		if (this.sparks) this.sparks.slowness = times;
		for (const blast of step.blasts) this.sparks?.blast(blast);
		if (isBig) this.shake(blastShake);

		const leavers = new Map(step.gone.map((gone) => [gone.piece.id, gone]));
		const light = leavers.size > BIG_CLEAR ? Math.ceil(twinkles / 2) : twinkles;
		for (const sprite of this.sprites) {
			const gone = leavers.get(sprite.id);
			if (!gone) continue;
			sprite.leaving = gone.into === null ? 'pop' : 'gather';
			if (gone.into !== null) this.slideTo(sprite, gone.into, clearMs);
			else this.sparks?.clear(gone.at, gone.piece.stone, gone.delay, clear, light);
			sprite.delay = gone.delay * times;
		}
		for (const { piece, at } of step.made) this.sprites.push({ ...spriteFor(piece, rowOf(at), columnOf(at)), born: true });
		this.addPopup(step);
		if (step.bonusSeconds) this.onBonusSeconds(step.bonusSeconds);

		const longestDelay = Math.max(...step.gone.map((gone) => gone.delay));
		await wait(longestDelay * times + clearMs);
		this.sprites = this.sprites.filter((sprite) => !leavers.has(sprite.id));
	}

	private playClearSounds(step: ClearStep, times: number) {
		const broken = step.gone.map((gone): StoneHit => ({ at: ((gone.delay + BREAK_MS) * times) / 1000, column: columnOf(gone.at) }));
		audio.clear(step.chain, broken);
		audio.buzz(step.blasts.length ? 30 : 12);
		if (step.made.length) audio.play('made', { delay: 0.12 });
		const shapes = new Set(step.blasts.map((blast) => blast.shape));
		if (shapes.has('row') || shapes.has('column')) audio.play('comet');
		if (shapes.has('burst')) audio.play('supernova');
		if (shapes.has('beams')) audio.play('moonstone');
	}

	private addPopup(step: ClearStep) {
		const center = step.made[0]?.at ?? step.gone[Math.floor(step.gone.length / 2)].at;
		this.showPopup(`+${step.points.toLocaleString('en')}`, center, 1 + 0.1 * (Math.min(step.chain, BIGGEST_CHAIN) - 1));
	}

	private showPopup(text: string, cell: number, size: number) {
		const id = ++this.popupId;
		// Kept off the edges, so the text is never cut.
		const column = Math.max(1, Math.min(SIZE - 2, columnOf(cell)));
		this.popups.push({ id, text, size, row: Math.max(1, rowOf(cell)), column });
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
		if (step.moonDrop) this.lightMoon();
		const { landsAt, landShake } = motionNumbers();
		const landings = this.dropTo(step.board, landsAt);
		audio.landings(landings);
		// The end of a fall (a bounce, a soft stop) may overlap the next clear.
		await wait(Math.max(0, ...landings.map((landing) => landing.at)) * 1000);
		this.shake(landShake);
	}

	/** The moment before something big: the sound drops away and the board draws in. */
	private async holdBreath(ms: number) {
		audio.hush(ms / 1000);
		if (this.sparks && !this.sparks.calm) {
			const frames = [{ transform: 'scale(1)' }, { transform: 'scale(0.982)' }, { transform: 'scale(0.982)' }];
			this.boardElement?.parentElement?.animate(frames, { duration: ms, easing: 'ease-out' });
		}
		await wait(ms);
	}

	/** Shakes the whole board, by this many pixels. */
	private shake(pixels: number) {
		if (!pixels || !this.sparks || this.sparks.calm) return;
		const frames = SHAKE_PATH.map(([x, y]) => ({ transform: `translate(${x * pixels}px, ${y * pixels}px)` }));
		this.boardElement?.parentElement?.animate(frames, { duration: SHAKE_MS, easing: 'ease-out' });
	}

	/** Lets every piece fall to its cell. Returns when each one touches down: at the part `landsAt` of its fall. */
	private dropTo(board: Board, landsAt: number): StoneHit[] {
		const { fallMs, stackMs } = motionNumbers();
		const cellById = new Map(board.map((piece, cell) => [piece!.id, cell]));
		const landings: StoneHit[] = [];
		for (const sprite of this.sprites) {
			const cell = cellById.get(sprite.id)!;
			const drop = rowOf(cell) - sprite.row;
			sprite.born = false;
			if (drop === 0) continue;
			sprite.motion = 'drop';
			// Like real gravity: four times as far takes twice as long.
			sprite.moveMs = Math.round(fallMs * Math.sqrt(drop));
			sprite.row = rowOf(cell);
			sprite.delay = Math.round(stackMs * (SIZE - 1 - sprite.row));
			landings.push({ at: (sprite.delay + sprite.moveMs * landsAt) / 1000, column: sprite.column });
		}
		return landings;
	}

	private lightMoon() {
		audio.play('moon');
		audio.buzz(40);
		this.moonGlows = true;
		flood();
		clearTimeout(this.moonTimer);
		this.moonTimer = window.setTimeout(() => (this.moonGlows = false), MOON_GLOW_MS);
	}

	private async showShuffle(board: Board) {
		this.showPopup('No moves left. Mixing the stones', cellAt(3, 3), 0.9);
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
