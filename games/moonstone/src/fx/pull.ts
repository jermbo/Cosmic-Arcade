/** The stones give their light to the moon: a stream from each one. Places are in pixels of the page. */
import type { LightCanvas } from './light-canvas.ts';
import { between, fade } from './math.ts';

export interface StoneLight {
	x: number;
	y: number;
	color: string;
}

const TRAVEL = 0.5;
const LATEST_START = 0.32;
const TAIL_BALLS = 9;

export function pullLight(light: LightCanvas, stones: StoneLight[], moon: { x: number; y: number }, stoneSize: number) {
	const farthest = Math.max(1, ...stones.map(({ x, y }) => Math.hypot(x - moon.x, y - moon.y)));
	for (const { x, y, color } of stones) {
		const distance = Math.hypot(moon.x - x, moon.y - y);
		// The nearest go first. All of them bend the same way, so together they make a whirl.
		const wait = (distance / farthest) * LATEST_START;
		const bend = distance * between(0.25, 0.45);
		const middle = { x: (x + moon.x) / 2 - ((moon.y - y) / (distance || 1)) * bend, y: (y + moon.y) / 2 + ((moon.x - x) / (distance || 1)) * bend };
		light.scene(wait, TRAVEL + 0.12, 'light', (_, age) => {
			for (let ball = 0; ball < TAIL_BALLS; ball++) {
				const part = Math.max(0, (age - ball * 0.014) / TRAVEL) ** 1.8;
				if (part > 1) continue;
				const back = 1 - part;
				const atX = back * back * x + 2 * back * part * middle.x + part * part * moon.x;
				const atY = back * back * y + 2 * back * part * middle.y + part * part * moon.y;
				light.glow(atX, atY, stoneSize * (0.62 - ball * 0.05), color, 0.75 * (1 - ball / TAIL_BALLS));
			}
		});
	}
	light.scene(0.1, 1.2, 'light', (_, age, life) => {
		const grown = Math.min(1, age / 0.7);
		light.glow(moon.x, moon.y, stoneSize * (1.5 + grown * 3.2), '#cfe0ff', grown * Math.min(1, fade(age, life) * 3));
	});
}
