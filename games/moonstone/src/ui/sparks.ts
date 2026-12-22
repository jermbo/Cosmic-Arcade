/** The light on the board: bursts, comet sweeps, rings and beams, on one canvas. It rests when nothing glows. */
import { frameLoop } from '@arcade/app-life';
import { columnOf, rowOf } from '../core/grid.ts';
import { BLAST_MS_PER_CELL, SIZE } from '../core/tuning.ts';
import type { Blast, Stone } from '../core/types.ts';
import { STONES } from '../core/types.ts';
import type { ClearId } from '../feel/motion-styles.ts';

const MOST_PIXEL_RATIO = 2;
const GRAVITY = 9;
const LIGHT = '#ffd35c';
const CORE = '#fffbe9';

/** Something that glows for a while. Places and sizes are in cells; `age` starts below 0 to wait. */
interface Glow {
	age: number;
	life: number;
	draw: (context: CanvasRenderingContext2D, age: number, life: number) => void;
}

const centerOf = (cell: number) => ({ x: columnOf(cell) + 0.5, y: rowOf(cell) + 0.5 });
const fade = (age: number, life: number) => Math.max(0, 1 - age / life);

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
	/** 2 plays all the light at half the speed. */
	slowness = 1;
	private readonly canvas: HTMLCanvasElement;
	private readonly context: CanvasRenderingContext2D;
	private glows: Glow[] = [];
	private colors = new Map<Stone, string>();
	private readonly loop = frameLoop((seconds) => this.frame(seconds), { wakeOnInput: false });
	private readonly resizer = new ResizeObserver(() => this.fit());

	constructor(canvas: HTMLCanvasElement) {
		this.canvas = canvas;
		this.context = canvas.getContext('2d')!;
		this.resizer.observe(canvas);
		this.readColors();
	}

	destroy() {
		this.loop.stop();
		this.resizer.disconnect();
	}

	/** Call after the theme changes. */
	readColors() {
		const style = getComputedStyle(document.documentElement);
		for (const stone of STONES) this.colors.set(stone, style.getPropertyValue(`--${stone}`).trim());
	}

	private fit() {
		const ratio = Math.min(MOST_PIXEL_RATIO, devicePixelRatio);
		this.canvas.width = Math.round(this.canvas.clientWidth * ratio);
		this.canvas.height = Math.round(this.canvas.clientHeight * ratio);
	}

	private frame(seconds: number): number {
		const { context, canvas } = this;
		context.setTransform(1, 0, 0, 1, 0, 0);
		context.clearRect(0, 0, canvas.width, canvas.height);
		const cellSize = canvas.width / SIZE;
		for (const glow of this.glows) {
			glow.age += seconds / this.slowness;
			if (glow.age < 0 || glow.age >= glow.life) continue;
			context.setTransform(cellSize, 0, 0, cellSize, 0, 0);
			context.globalAlpha = 1;
			glow.draw(context, glow.age, glow.life);
		}
		this.glows = this.glows.filter((glow) => glow.age < glow.life);
		return this.glows.length ? Infinity : 0;
	}

	private add(delay: number, life: number, draw: Glow['draw']) {
		if (this.calm) return;
		this.glows.push({ age: -delay / 1000, life, draw });
		this.loop.wake();
	}

	/** What a cleared stone leaves behind: the bits of its clear style, and `twinkles` of light. */
	clear(cell: number, stone: Stone | null, delay: number, style: ClearId, twinkles: number) {
		const color = stone ? this.colors.get(stone)! : LIGHT;
		if (style === 'crack') this.shards(cell, color, delay);
		else if (style === 'crumble') this.crumble(cell, color, delay);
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
			this.add(delay + 60, 0.42 + Math.random() * 0.25, (context, age, life) => {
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
			this.add(delay + 90, 0.55, (context, age, life) => {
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

	/** Dark lines run over the stone, then it falls apart: big parts, grit, and a breath of pale dust. */
	private crumble(cell: number, color: string, delay: number) {
		const { x, y } = centerOf(cell);
		this.cracks(x, y, delay);
		this.shards(cell, color, delay);
		for (let index = 0; index < 9; index++) {
			const startX = x + (Math.random() - 0.5) * 0.6;
			const startY = y + (Math.random() - 0.5) * 0.5;
			const speedX = (Math.random() - 0.5) * 1.6;
			const size = 0.03 + Math.random() * 0.035;
			this.add(delay + 90 + Math.random() * 60, 0.5, (context, age, life) => {
				context.globalAlpha = Math.min(1, fade(age, life) * 2);
				context.fillStyle = index % 3 ? color : '#cfc8d6';
				context.fillRect(startX + speedX * age, startY + (GRAVITY * age * age) / 2, size, size);
			});
		}
		this.add(delay + 90, 0.6, (context, age, life) => {
			const reach = 0.35 + age * 0.7;
			const puff = context.createRadialGradient(x, y, 0, x, y, reach);
			puff.addColorStop(0, '#cfc8d6');
			puff.addColorStop(1, '#cfc8d600');
			context.globalAlpha = fade(age, life) * 0.4;
			context.fillStyle = puff;
			context.fillRect(x - reach, y - reach, reach * 2, reach * 2);
		});
	}

	private cracks(x: number, y: number, delay: number) {
		const turn = Math.random() * Math.PI * 2;
		const lines = Array.from({ length: 4 }, (_, line) => {
			const angle = turn + (line / 4) * Math.PI * 2;
			return [0.12, 0.24, 0.4].map((reach) => {
				const bent = angle + (Math.random() - 0.5) * 0.7;
				return { x: x + Math.cos(bent) * reach, y: y + Math.sin(bent) * reach };
			});
		});
		this.add(delay, 0.1, (context, age, life) => {
			const shown = Math.ceil((age / life) * 3);
			context.strokeStyle = '#120a18';
			context.lineWidth = 0.045;
			context.beginPath();
			for (const line of lines) {
				context.moveTo(x, y);
				for (const point of line.slice(0, shown)) context.lineTo(point.x, point.y);
			}
			context.stroke();
		});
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
			this.add(delay + Math.random() * 120, 0.7 + Math.random() * 0.4, (context, age, life) => {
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
		this.add(delay + 40, 0.34, (context, age, life) => {
			const size = 0.45 + age * 1.2;
			const light = context.createRadialGradient(x, y, 0, x, y, size);
			light.addColorStop(0, '#fffbe9');
			light.addColorStop(1, '#fffbe900');
			context.globalAlpha = fade(age, life) * 0.9;
			context.fillStyle = light;
			context.fillRect(x - size, y - size, size * 2, size * 2);
		});
	}

	blast(blast: Blast) {
		if (blast.shape === 'beams') return this.beams(blast.at, blast.targets, blast.delay);
		if (blast.shape === 'burst') return this.ring(blast.at, blast.radius, blast.delay);
		this.sweep(blast.at, blast.shape === 'column', blast.delay);
	}

	/** Two comets fly apart along the line, each with a tail. */
	private sweep(cell: number, down: boolean, delay: number) {
		const { x, y } = centerOf(cell);
		const speed = 1000 / BLAST_MS_PER_CELL;
		this.add(delay, 0.55, (context, age, life) => {
			context.translate(x, y);
			if (down) context.rotate(Math.PI / 2);
			context.globalAlpha = Math.min(1, fade(age, life) * 1.6);
			const reach = age * speed;
			const thickness = 0.34 * fade(age, life);
			context.fillStyle = LIGHT;
			context.beginPath();
			context.ellipse(0, 0, reach, thickness, 0, 0, Math.PI * 2);
			context.fill();
			context.fillStyle = CORE;
			context.beginPath();
			context.ellipse(0, 0, reach, thickness * 0.45, 0, 0, Math.PI * 2);
			context.arc(reach, 0, 0.26, 0, Math.PI * 2);
			context.arc(-reach, 0, 0.26, 0, Math.PI * 2);
			context.fill();
		});
	}

	private ring(cell: number, radius: number, delay: number) {
		const { x, y } = centerOf(cell);
		const size = radius + 0.7;
		this.add(delay, 0.5, (context, age, life) => {
			const grown = 1 - fade(age, life) ** 3;
			context.globalAlpha = fade(age, life) * 0.55;
			context.fillStyle = LIGHT;
			context.beginPath();
			context.arc(x, y, size * grown, 0, Math.PI * 2);
			context.fill();
			context.globalAlpha = fade(age, life);
			context.strokeStyle = CORE;
			context.lineWidth = 0.22 * fade(age, life) + 0.03;
			context.stroke();
		});
	}

	/** Threads of light from a moonstone to each piece it takes. */
	private beams(cell: number, targets: number[], delay: number) {
		const from = centerOf(cell);
		targets.forEach((target, index) => {
			const to = centerOf(target);
			this.add(delay + index * 45, 0.5, (context, age, life) => {
				const reached = Math.min(1, age / 0.22);
				const tip = { x: from.x + (to.x - from.x) * reached, y: from.y + (to.y - from.y) * reached };
				context.globalAlpha = Math.min(1, fade(age, life) * 2);
				context.lineCap = 'round';
				for (const [color, width] of [[LIGHT, 0.16], [CORE, 0.06]] as const) {
					context.strokeStyle = color;
					context.lineWidth = width;
					context.beginPath();
					context.moveTo(from.x, from.y);
					context.lineTo(tip.x, tip.y);
					context.stroke();
				}
				context.fillStyle = CORE;
				context.beginPath();
				context.arc(tip.x, tip.y, 0.16, 0, Math.PI * 2);
				context.fill();
			});
		});
	}
}
