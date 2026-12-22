/** Shows what the rules decided: moves the pieces on the screen step by step, with light and sound. */
import { tick } from 'svelte';
import type { StoneHit } from '../app/audio.ts';
import { audio } from '../app/audio.ts';
import type { Game } from '../core/game.ts';
import { cellAt, columnOf, rowOf } from '../core/grid.ts';
import { SIZE } from '../core/tuning.ts';
import type { Board, Piece, Step, Tally } from '../core/types.ts';
import { motionNumbers } from '../feel/feel.svelte.ts';
import type { Spot } from '../core/rooms.ts';
import { phaseAt } from '../core/rooms.ts';
import { flood, flyTo, stepTo, temple, tremble } from '../feel/temple.svelte.ts';
import { BREAK_AFTER } from '../fx/breaking.ts';
import type { StoneLight } from '../fx/pull.ts';
import type { Sparks } from '../fx/sparks.ts';

/** Where in a clear the stone breaks, in ms. style.css (leave-crack) waits as long. */
const BREAK_MS = BREAK_AFTER * 1000;
const SHUFFLE_MS = 650;
const MOON_GLOW_MS = 2600;
const POPUP_MS = 1100;
/** Before a flight the stones give their light away, and after it they drop in, row by row from the bottom. */
const GIVE_LIGHT_MS = 420;
/** At a new phase of the moon, a ring of light passes under the stones and lifts each one for a moment. */
const LIFT = { ms: 420, msPerCell: 42, blocksMs: 650 };
const DROP_IN = { ms: 420, rowGapMs: 38, columnGapMs: 9 };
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
		// A full moon opens the next floor instead (flyOn).
		const isFull = steps.some((step) => step.type === 'fall' && step.moonDrop);
		const phase = phaseAt(this.moonlight);
		if (!isFull && phase > temple.phase) await this.stepAhead(phase);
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
		if (this.sparks) this.sparks.slowness = times;
		if (isBig && holdMs) {
			this.sparks?.charge(step.blasts, holdMs / times);
			await this.holdBreath(holdMs);
		}
		if (isBig || step.chain >= DUST_FROM_WAVE) tremble();
		this.tally = step.tally;
		this.playClearSounds(step, times);
		for (const blast of step.blasts) this.sparks?.blast(blast);
		if (isBig) this.shake(blastShake);

		const leavers = new Map(step.gone.map((gone) => [gone.piece.id, gone]));
		const burst = step.blasts.find((blast) => blast.shape === 'burst');
		const isMany = leavers.size > BIG_CLEAR;
		const light = isMany ? Math.ceil(twinkles / 2) : twinkles;
		for (const sprite of this.sprites) {
			const gone = leavers.get(sprite.id);
			if (!gone) continue;
			sprite.leaving = gone.into === null ? 'pop' : 'gather';
			if (gone.into !== null) this.slideTo(sprite, gone.into, clearMs);
			else this.sparks?.clear(gone.at, gone.piece.stone, gone.delay, clear, light, { few: isMany, from: burst?.at ?? null });
			sprite.delay = gone.delay * times;
		}
		for (const { piece, at } of step.made) {
			this.sprites.push({ ...spriteFor(piece, rowOf(at), columnOf(at)), born: true });
			this.sparks?.made(at, piece.stone);
		}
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

	private moonOnPage(): DOMRect | undefined {
		return this.boardElement?.closest('.play-layout, .lab-stage')?.querySelector('.moon')?.getBoundingClientRect();
	}

	/** The small step: the moon reaches a new phase, and you go a bit deeper into the room. */
	async stepAhead(phase: number) {
		const board = this.boardElement;
		const moon = this.moonOnPage();
		if (!board || !moon) return;
		const from = { x: moon.x + moon.width / 2, y: moon.y + moon.height / 2 };
		stepTo(phase, from);
		audio.buzz(20);
		if (this.sparks?.calm ?? true) return;
		const area = board.getBoundingClientRect();
		const cell = area.width / SIZE;
		const frames = [{ transform: 'none' }, { transform: 'translateY(-9%) scale(1.13)', offset: 0.4 }, { transform: 'none' }];
		// The sprites are in the same order as the pieces on the page.
		[...board.querySelectorAll('.piece-in')].forEach((stone, index) => {
			const { row, column } = this.sprites[index];
			const distance = Math.hypot(area.x + (column + 0.5) * cell - from.x, area.y + (row + 0.5) * cell - from.y) / cell;
			stone.animate(frames, { duration: LIFT.ms, delay: distance * LIFT.msPerCell, easing: 'ease-in-out' });
		});
		await wait(LIFT.blocksMs);
	}

	/** The big step: flies to the next floor. The stones come along. */
	async flyOn(to: Spot) {
		const board = this.boardElement;
		const moon = this.moonOnPage();
		if (!board || !moon) return;
		this.busy = true;
		clearTimeout(this.moonTimer);
		this.moonGlows = true;
		const isCalm = this.sparks?.calm ?? true;
		const area = board.getBoundingClientRect();
		const stoneSize = area.width / SIZE;
		const hidden = isCalm ? [] : this.dimStones(board);
		await flyTo({
			to,
			moon: { x: moon.x + moon.width / 2, y: moon.y + moon.height / 2 },
			stones: this.stoneLights(area, stoneSize),
			stoneSize,
			onInside: () => (this.moonGlows = false),
			onArrive: () => {
				hidden.forEach((animation) => animation.cancel());
				if (!isCalm) this.dropIn(board);
			},
		});
		// A flight that was cut short never arrived.
		hidden.forEach((animation) => animation.cancel());
		this.moonGlows = false;
		this.busy = false;
	}

	private stoneLights(area: DOMRect, stoneSize: number): StoneLight[] {
		const style = getComputedStyle(document.documentElement);
		return this.sprites.map(({ piece, row, column }) => ({
			x: area.x + (column + 0.5) * stoneSize,
			y: area.y + (row + 0.5) * stoneSize,
			color: piece.stone ? style.getPropertyValue(`--${piece.stone}`).trim() : '#dfe9ff',
		}));
	}

	private dimStones(board: HTMLElement): Animation[] {
		const frames = [{ transform: 'none', opacity: 1 }, { transform: 'scale(1.12)', opacity: 1, offset: 0.3 }, { transform: 'scale(0.3)', opacity: 0 }];
		return [...board.querySelectorAll('.piece-in')].map((stone) => stone.animate(frames, { duration: GIVE_LIGHT_MS, easing: 'ease-in', fill: 'forwards' }));
	}

	private dropIn(board: HTMLElement) {
		const frames = [{ transform: 'translateY(-160%) scale(0.8)', opacity: 0 }, { opacity: 1, offset: 0.4 }, { transform: 'none', opacity: 1 }];
		const landings: StoneHit[] = [];
		// The sprites are in the same order as the pieces on the page.
		[...board.querySelectorAll('.piece-in')].forEach((stone, index) => {
			const { row, column } = this.sprites[index];
			const delay = (SIZE - 1 - row) * DROP_IN.rowGapMs + column * DROP_IN.columnGapMs;
			stone.animate(frames, { duration: DROP_IN.ms, delay, easing: 'cubic-bezier(0.5, 0, 0.9, 0.7)', fill: 'backwards' });
			landings.push({ at: (delay + DROP_IN.ms) / 1000, column });
		});
		audio.landings(landings);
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
