/** All light on one board. The stage says what happens; this picks the effect for it. */
import { SIZE } from '../core/tuning.ts';
import type { Blast, Stone } from '../core/types.ts';
import { STONES } from '../core/types.ts';
import type { ClearId } from '../feel/motion-styles.ts';
import { breakStone } from './breaking.ts';
import type { Layer } from './light-canvas.ts';
import { LightCanvas } from './light-canvas.ts';
import { centerOf, fade } from './math.ts';
import { charge, dim, playBlast, playMade } from './powers.ts';

/** The canvas reaches this many cells past the board on every side, so light can fly off it. style.css uses it too. */
export const MARGIN = 2;
const CANVAS_CELLS = SIZE + MARGIN * 2;
const GRAVITY = 9;
const LIGHT = '#ffd35c';
const CORE = '#fffbe9';

function drawTwinkle(context: CanvasRenderingContext2D, size: number) {
	context.beginPath();
	context.moveTo(0, -size);
	context.quadraticCurveTo(0, 0, size, 0);
	context.quadraticCurveTo(0, 0, 0, size);
	context.quadraticCurveTo(0, 0, -size, 0);
	context.quadraticCurveTo(0, 0, 0, -size);
	context.fill();
}

export class Sparks {
	/** Calm motion: no light at all. */
	calm = false;
	private readonly light: LightCanvas;
	private readonly colors = new Map<Stone, string>();

	constructor(canvas: HTMLCanvasElement) {
		this.light = new LightCanvas(canvas, ({ clientWidth, clientHeight }) => {
			const unitX = clientWidth / CANVAS_CELLS;
			const unitY = clientHeight / CANVAS_CELLS;
			return { left: unitX * MARGIN, top: unitY * MARGIN, unitX, unitY };
		});
		this.readColors();
	}

	destroy() {
		this.light.destroy();
	}

	/** 2 plays all the light at half the speed. */
	set slowness(times: number) {
		this.light.slowness = times;
	}

	/** Call after the theme changes. */
	readColors() {
		const style = getComputedStyle(document.documentElement);
		for (const stone of STONES) this.colors.set(stone, style.getPropertyValue(`--${stone}`).trim());
	}

	private colorOf = (stone: Stone | null) => (stone ? this.colors.get(stone)! : LIGHT);

	private add(delay: number, layer: Layer, life: number, draw: (context: CanvasRenderingContext2D, age: number, life: number) => void) {
		this.light.scene(delay / 1000, life, layer, draw);
	}

	/** The moment before the blasts, for as long as the board holds its breath. */
	charge(blasts: Blast[], ms: number) {
		if (this.calm) return;
		dim(this.light, 0, ms / 1000 + 0.9, 0.5);
		for (const blast of blasts.filter(({ delay }) => delay === 0)) charge(this.light, blast, ms / 1000);
	}

	blast(blast: Blast) {
		if (!this.calm) playBlast(this.light, blast);
	}

	made(cell: number, stone: Stone | null) {
		if (!this.calm) playMade(this.light, cell, this.colorOf(stone), 0.05);
	}

	/** What a cleared stone leaves behind: the bits of its clear style, and `twinkles` of light. */
	clear(cell: number, stone: Stone | null, delay: number, style: ClearId, twinkles: number, { few = false, from = null }: { few?: boolean; from?: number | null } = {}) {
		if (this.calm) return;
		const color = this.colorOf(stone);
		if (style === 'crumble' && stone) breakStone(this.light, cell, stone, color, delay / 1000, few, from === null ? null : centerOf(from));
		else if (style === 'crack') this.shards(cell, color, delay);
		else if (style === 'dust') this.dust(cell, color, delay);
		else if (style === 'shine') this.flash(cell, delay);
		this.twinkles(cell, color, delay, twinkles);
	}

	private twinkles(cell: number, color: string, delay: number, count: number) {
		const { x, y } = centerOf(cell);
		const turn = Math.random() * Math.PI;
		for (let index = 0; index < count; index++) {
			const angle = turn + (index / count) * Math.PI * 2;
			const speed = 1.4 + Math.random() * 1.4;
			const size = 0.08 + Math.random() * 0.1;
			this.add(delay + 60, 'solid', 0.42 + Math.random() * 0.25, (context, age, life) => {
				context.translate(x + Math.cos(angle) * speed * age, y + Math.sin(angle) * speed * age);
				context.rotate(age * 3);
				context.fillStyle = index % 2 ? CORE : color;
				drawTwinkle(context, size * (0.3 + fade(age, life)));
			});
		}
	}

	/** Flat broken pieces that fly apart and fall. */
	private shards(cell: number, color: string, delay: number) {
		const { x, y } = centerOf(cell);
		const count = 6;
		for (let index = 0; index < count; index++) {
			const angle = ((index + Math.random() * 0.6) / count) * Math.PI * 2;
			const speed = 1 + Math.random() * 1.6;
			const size = 0.13 + Math.random() * 0.1;
			const spin = (Math.random() - 0.5) * 12;
			// Lit from above: the shards that fly up are the bright ones.
			const shade = Math.sin(angle) < 0 ? '#ffffff55' : '#00000055';
			this.add(delay + 90, 'solid', 0.55, (context, age, life) => {
				context.translate(x + Math.cos(angle) * (0.18 + speed * age), y + Math.sin(angle) * (0.18 + speed * age) + (GRAVITY * age * age) / 2 - age);
				context.rotate(angle + spin * age);
				context.globalAlpha = Math.min(1, fade(age, life) * 2.5);
				context.beginPath();
				context.moveTo(-size, -size * 0.5);
				context.lineTo(size, -size * 0.2);
				context.lineTo(-size * 0.2, size * 0.8);
				context.closePath();
				for (const fill of [color, shade]) {
					context.fillStyle = fill;
					context.fill();
				}
			});
		}
	}

	/** Small grains that drift up and away. */
	private dust(cell: number, color: string, delay: number) {
		const { x, y } = centerOf(cell);
		for (let index = 0; index < 12; index++) {
			const startX = x + (Math.random() - 0.5) * 0.7;
			const startY = y + (Math.random() - 0.5) * 0.7;
			const driftX = 0.25 + Math.random() * 0.5;
			const driftY = 0.3 + Math.random() * 0.6;
			const size = 0.025 + Math.random() * 0.04;
			this.add(delay + Math.random() * 120, 'solid', 0.7 + Math.random() * 0.4, (context, age, life) => {
				context.globalAlpha = fade(age, life);
				context.fillStyle = index % 3 ? color : CORE;
				context.beginPath();
				context.arc(startX + driftX * age, startY - driftY * age, size, 0, Math.PI * 2);
				context.fill();
			});
		}
	}

	/** A quick white glow, as if the light inside gets out. */
	private flash(cell: number, delay: number) {
		const { x, y } = centerOf(cell);
		this.add(delay + 40, 'light', 0.34, (context, age, life) => {
			const size = 0.45 + age * 1.2;
			const light = context.createRadialGradient(x, y, 0, x, y, size);
			light.addColorStop(0, '#fffbe9');
			light.addColorStop(1, '#fffbe900');
			context.globalAlpha = fade(age, life) * 0.9;
			context.fillStyle = light;
			context.fillRect(x - size, y - size, size * 2, size * 2);
		});
	}
}
