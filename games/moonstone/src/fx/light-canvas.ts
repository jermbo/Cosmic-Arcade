/**
 * One canvas of light. It draws two kinds of things: scenes (a function with a start and a life) and
 * motes (small bits of light that fly by themselves). It rests when nothing is alive.
 *
 * Units: the owner picks them (cells for the board, pixels for the whole screen). Times are in seconds.
 */
import { frameLoop } from '@arcade/app-life';

const MOST_PIXEL_RATIO = 2;
const SPRITE_PIXELS = 64;
/** After a pause, the light goes on from where it was. A slow phone still keeps up with the stones. */
const LONGEST_FRAME = 0.25;

/** 'solid' things are under the light: broken stone, shade. 'light' adds up, so it glows where it crosses. */
export type Layer = 'solid' | 'light';

interface Scene {
	age: number;
	life: number;
	layer: Layer;
	draw: (context: CanvasRenderingContext2D, age: number, life: number) => void;
}

export interface Mote {
	x: number;
	y: number;
	speedX?: number;
	speedY?: number;
	size: number;
	color: string;
	life: number;
	/** Seconds before it shows. */
	wait?: number;
	/** The share of its speed it loses each second: 0 is none, 4 is a lot. */
	drag?: number;
	gravity?: number;
	/** Above 0 it is drawn as a streak along its path: how many seconds of travel it covers. */
	streak?: number;
}

export interface View {
	/** Where 0 0 is, in pixels of the page from the corner of the canvas. */
	left: number;
	top: number;
	/** Pixels of the page in one unit. */
	unitX: number;
	unitY: number;
}

export class LightCanvas {
	/** 2 plays everything at half the speed. */
	slowness = 1;
	private readonly canvas: HTMLCanvasElement;
	private readonly context: CanvasRenderingContext2D;
	private readonly viewOf: (canvas: HTMLCanvasElement) => View;
	private readonly sprites = new Map<string, HTMLCanvasElement>();
	private scenes: Scene[] = [];
	private motes: Required<Mote>[] = [];
	private view: View = { left: 0, top: 0, unitX: 1, unitY: 1 };
	private ratio = 1;
	private readonly loop = frameLoop((seconds) => this.frame(seconds), { wakeOnInput: false });
	private readonly resizer = new ResizeObserver(() => this.fit());

	constructor(canvas: HTMLCanvasElement, viewOf: (canvas: HTMLCanvasElement) => View) {
		this.canvas = canvas;
		this.context = canvas.getContext('2d')!;
		this.viewOf = viewOf;
		this.fit();
		this.resizer.observe(canvas);
	}

	destroy() {
		this.loop.stop();
		this.resizer.disconnect();
	}

	/** Adds a scene that starts after `wait` seconds. */
	scene(wait: number, life: number, layer: Layer, draw: Scene['draw']) {
		this.scenes.push({ age: -wait, life, layer, draw });
		this.loop.wake();
	}

	mote(mote: Mote) {
		this.motes.push({ speedX: 0, speedY: 0, wait: 0, drag: 0, gravity: 0, streak: 0, ...mote });
		this.loop.wake();
	}

	/** Draws one soft ball of light now. For use inside a scene. */
	glow(x: number, y: number, size: number, color: string, strength = 1) {
		if (strength <= 0 || size <= 0) return;
		this.context.globalAlpha = Math.min(1, strength);
		this.context.drawImage(this.spriteOf(color), x - size, y - size, size * 2, size * 2);
	}

	/** Like a glow, but all in its color: for clouds and dust. */
	cloud(x: number, y: number, size: number, color: string, strength = 1) {
		if (strength <= 0 || size <= 0) return;
		this.context.globalAlpha = Math.min(1, strength);
		this.context.drawImage(this.spriteOf(color, false), x - size, y - size, size * 2, size * 2);
	}

	private fit() {
		this.ratio = Math.min(MOST_PIXEL_RATIO, devicePixelRatio);
		this.canvas.width = Math.round(this.canvas.clientWidth * this.ratio);
		this.canvas.height = Math.round(this.canvas.clientHeight * this.ratio);
		this.view = this.viewOf(this.canvas);
	}

	/** A ball of light, with a white heart or without. Each one is drawn once and kept. */
	private spriteOf(color: string, hasHeart = true): HTMLCanvasElement {
		const key = `${color} ${hasHeart}`;
		const known = this.sprites.get(key);
		if (known) return known;
		const sprite = document.createElement('canvas');
		sprite.width = sprite.height = SPRITE_PIXELS;
		const context = sprite.getContext('2d')!;
		const half = SPRITE_PIXELS / 2;
		context.fillStyle = color;
		context.fillRect(0, 0, SPRITE_PIXELS, SPRITE_PIXELS);
		if (hasHeart) {
			const heart = context.createRadialGradient(half, half, 0, half, half, half * 0.4);
			heart.addColorStop(0, '#fff');
			heart.addColorStop(1, '#fff0');
			context.fillStyle = heart;
			context.fillRect(0, 0, SPRITE_PIXELS, SPRITE_PIXELS);
		}
		const edge = context.createRadialGradient(half, half, 0, half, half, half);
		for (const [at, strength] of [[0, 1], [0.14, 0.8], [0.35, 0.3], [0.65, 0.07], [1, 0]]) edge.addColorStop(at, `rgb(0 0 0 / ${strength})`);
		context.globalCompositeOperation = 'destination-in';
		context.fillStyle = edge;
		context.fillRect(0, 0, SPRITE_PIXELS, SPRITE_PIXELS);
		this.sprites.set(key, sprite);
		return sprite;
	}

	private toUnits() {
		const { left, top, unitX, unitY } = this.view;
		this.context.setTransform(unitX * this.ratio, 0, 0, unitY * this.ratio, left * this.ratio, top * this.ratio);
	}

	private frame(realSeconds: number): number {
		const seconds = Math.min(LONGEST_FRAME, realSeconds) / this.slowness;
		const { context, canvas } = this;
		context.setTransform(1, 0, 0, 1, 0, 0);
		context.globalAlpha = 1;
		context.globalCompositeOperation = 'source-over';
		context.clearRect(0, 0, canvas.width, canvas.height);
		for (const scene of this.scenes) scene.age += seconds;
		this.drawScenes('solid');
		context.globalCompositeOperation = 'lighter';
		this.drawScenes('light');
		this.toUnits();
		for (const mote of this.motes) this.moveMote(mote, seconds);
		this.scenes = this.scenes.filter((scene) => scene.age < scene.life);
		this.motes = this.motes.filter((mote) => mote.life > 0);
		return this.scenes.length + this.motes.length ? Infinity : 0;
	}

	private drawScenes(layer: Layer) {
		for (const scene of this.scenes) {
			if (scene.layer !== layer || scene.age < 0 || scene.age >= scene.life) continue;
			this.toUnits();
			this.context.globalAlpha = 1;
			scene.draw(this.context, scene.age, scene.life);
		}
	}

	private moveMote(mote: Required<Mote>, seconds: number) {
		if (mote.wait > 0) return void (mote.wait -= seconds);
		mote.life -= seconds;
		const kept = Math.exp(-mote.drag * seconds);
		mote.speedX *= kept;
		mote.speedY = mote.speedY * kept + mote.gravity * seconds;
		mote.x += mote.speedX * seconds;
		mote.y += mote.speedY * seconds;
		// It is at full strength until its last third of a second.
		const strength = Math.min(1, mote.life * 3);
		if (strength <= 0) return;
		if (!mote.streak) return this.glow(mote.x, mote.y, mote.size, mote.color, strength);
		this.context.globalAlpha = strength;
		this.context.strokeStyle = mote.color;
		this.context.lineWidth = mote.size * 0.4;
		this.context.lineCap = 'round';
		this.context.beginPath();
		this.context.moveTo(mote.x - mote.speedX * mote.streak, mote.y - mote.speedY * mote.streak);
		this.context.lineTo(mote.x, mote.y);
		this.context.stroke();
	}
}
