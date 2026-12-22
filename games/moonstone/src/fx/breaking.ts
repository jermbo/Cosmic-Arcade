/** How stones break: they come apart along their own facets, with light in the seams. */
import type { Stone } from '../core/types.ts';
import { CUTS } from '../ui/cuts.ts';
import type { LightCanvas } from './light-canvas.ts';
import { between, centerOf, fade } from './math.ts';

/** The light runs through the seams this long before the stone breaks. The sound waits as long. */
export const BREAK_AFTER = 0.09;
const GRAVITY = 15;
const DUST = '#c3cbe0';

interface Chunk {
	/** Around its own middle, in cells. */
	shape: Path2D;
	x: number;
	y: number;
	light: number;
}

const chunksOf = new Map<Stone, Chunk[]>();
const seamsOf = new Map<Stone, Path2D>();

/** Every facet is a chunk, and the flat top breaks in wedges. Many small facets go in pairs. */
function cutUp(stone: Stone): Chunk[] {
	const known = chunksOf.get(stone);
	if (known) return known;
	const { facets, middle } = CUTS[stone];
	const step = facets.length > 7 ? 2 : 1;
	const chunks: Chunk[] = [];
	const add = (points: [number, number][], light: number) => {
		const x = points.reduce((sum, point) => sum + point[0], 0) / points.length;
		const y = points.reduce((sum, point) => sum + point[1], 0) / points.length;
		const shape = new Path2D();
		points.forEach(([pointX, pointY], index) => shape[index ? 'lineTo' : 'moveTo']((pointX - x) / 100, (pointY - y) / 100));
		shape.closePath();
		chunks.push({ shape, x: x / 100 - 0.5, y: y / 100 - 0.5, light });
	};
	for (let index = 0; index < facets.length; index += step) {
		const first = facets[index];
		const last = facets[Math.min(index + step - 1, facets.length - 1)];
		const [outerStart, , , innerStart] = first.corners;
		const [, outerEnd, innerEnd] = last.corners;
		add([outerStart, outerEnd, innerEnd, innerStart], first.light);
		add([innerStart, innerEnd, middle], first.light * 0.4 + 0.12);
	}
	chunksOf.set(stone, chunks);
	return chunks;
}

function seams(stone: Stone): Path2D {
	const known = seamsOf.get(stone);
	if (known) return known;
	const path = new Path2D();
	const { facets, middle } = CUTS[stone];
	const at = ([x, y]: [number, number]): [number, number] => [x / 100 - 0.5, y / 100 - 0.5];
	facets.forEach(({ corners }, index) => {
		if (facets.length > 7 && index % 2) return;
		path.moveTo(...at(middle));
		path.lineTo(...at(corners[3]));
		path.lineTo(...at(corners[0]));
	});
	seamsOf.set(stone, path);
	return path;
}

/** `blown` pushes the chunks away from a place, for a blast. */
export function breakStone(light: LightCanvas, cell: number, stone: Stone, color: string, wait: number, few: boolean, blown: { x: number; y: number } | null) {
	const { x, y } = centerOf(cell);
	light.scene(wait, BREAK_AFTER + 0.05, 'light', (context, age, life) => {
		context.translate(x, y);
		context.lineWidth = 0.045;
		context.globalAlpha = Math.min(1, age / 0.05) * Math.min(1, fade(age, life) * 3);
		context.strokeStyle = '#ffe9b8';
		context.stroke(seams(stone));
		light.glow(0, 0, 0.75, color, 0.8);
	});

	for (const chunk of cutUp(stone)) {
		if (few && Math.random() < 0.5) continue;
		const away = Math.hypot(chunk.x, chunk.y) || 1;
		const speed = between(1.1, 3.2);
		let speedX = (chunk.x / away) * speed + between(-0.5, 0.5);
		let speedY = (chunk.y / away) * speed - between(0.6, 2.4);
		if (blown) {
			const fromX = x - blown.x;
			const fromY = y - blown.y;
			const distance = Math.hypot(fromX, fromY) || 1;
			speedX += (fromX / distance) * 4.5;
			speedY += (fromY / distance) * 4.5;
		}
		const spin = between(-9, 9);
		const tumble = between(4, 11);
		const tilt = Math.random() * Math.PI;
		light.scene(wait + BREAK_AFTER, between(0.6, 0.95), 'solid', (context, age, life) => {
			context.translate(x + chunk.x + speedX * age, y + chunk.y + speedY * age + (GRAVITY * age * age) / 2);
			context.rotate(spin * age);
			// It turns over as it falls, and flashes when it faces the light.
			const facing = Math.cos(tumble * age);
			context.scale(1, 0.25 + 0.75 * Math.abs(facing));
			context.globalAlpha = Math.min(1, fade(age, life) * 3);
			context.fillStyle = color;
			context.fill(chunk.shape);
			const shine = chunk.light + 0.5 * Math.sin(tumble * age + tilt) * Math.min(1, age * 6);
			context.fillStyle = shine > 0 ? `rgb(255 255 255 / ${Math.min(0.75, shine * 0.6)})` : `rgb(11 4 20 / ${Math.min(0.6, -shine * 0.55)})`;
			context.fill(chunk.shape);
		});
	}
	for (let index = 0; index < (few ? 3 : 7); index++) {
		const angle = Math.random() * Math.PI * 2;
		light.mote({ x, y, speedX: Math.cos(angle) * between(1, 4), speedY: Math.sin(angle) * between(1, 4) - 1, size: between(0.05, 0.13), color: index % 3 ? color : '#ffe9b8', life: between(0.35, 0.8), wait: wait + BREAK_AFTER, drag: 2.5, gravity: 4 });
	}
	light.scene(wait + BREAK_AFTER, 0.7, 'solid', (_, age, life) => light.cloud(x, y - age * 0.2, 0.35 + age * 0.8, DUST, fade(age, life) * 0.22));
}
