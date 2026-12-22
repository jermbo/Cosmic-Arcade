/** The light on the board: bursts, comet sweeps, rings and beams, on one canvas. It rests when nothing glows. */
import { frameLoop } from '@arcade/app-life';
import { columnOf, rowOf } from '../core/grid.ts';
import { BLAST_MS_PER_CELL, SIZE } from '../core/tuning.ts';
import type { Blast, Charm } from '../core/types.ts';
import { CHARMS } from '../core/types.ts';

const MOST_PIXEL_RATIO = 2;
const GRAVITY = 9;
/** Which kit color each charm wears. The same list is in style.css (.tone-*). */
export const CHARM_COLORS: Record<Charm, string> = { sun: '--c0', cloud: '--c1', star: '--c2', swirl: '--c3', ringed: '--c4', rocket: '--c5', ufo: '--c7' };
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
	private readonly canvas: HTMLCanvasElement;
	private readonly context: CanvasRenderingContext2D;
	private glows: Glow[] = [];
	private colors = new Map<Charm, string>();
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
		for (const charm of CHARMS) this.colors.set(charm, style.getPropertyValue(CHARM_COLORS[charm]).trim());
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
			glow.age += seconds;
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

	/** A cleared piece bursts into a few twinkles of its color. */
	pop(cell: number, charm: Charm | null, delay: number, count = 5) {
		const { x, y } = centerOf(cell);
		const color = charm ? this.colors.get(charm)! : LIGHT;
		const turn = Math.random() * Math.PI;
		for (let index = 0; index < count; index++) {
			const angle = turn + (index / count) * Math.PI * 2;
			const speed = 1.6 + Math.random() * 1.8;
			const size = 0.1 + Math.random() * 0.1;
			this.add(delay + 60, 0.42 + Math.random() * 0.25, (context, age, life) => {
				context.translate(x + Math.cos(angle) * speed * age, y + Math.sin(angle) * speed * age + (GRAVITY * age * age) / 2 - age);
				context.rotate(age * 5);
				context.fillStyle = color;
				drawTwinkle(context, size * (0.4 + fade(age, life)));
			});
		}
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
