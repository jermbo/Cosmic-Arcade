// The small drawings that tell shapes and fittings apart on the 2D plan.
import { FITTINGS } from '../config/blocks.ts';
import { fittingOf, isBlock, shapeOf, tiltOf, turnOf } from '../engine/cell.ts';

type Drawing = (path: CanvasRenderingContext2D, size: number) => void;

const line = (path: CanvasRenderingContext2D, size: number, ...points: number[]) => {
	path.moveTo(points[0] * size, points[1] * size);
	for (let at = 2; at < points.length; at += 2) path.lineTo(points[at] * size, points[at + 1] * size);
};
const box = (path: CanvasRenderingContext2D, size: number, x: number, y: number, width: number, height: number) => path.rect(x * size, y * size, width * size, height * size);
const circle = (path: CanvasRenderingContext2D, size: number, radius: number) => {
	path.moveTo(radius * size, 0);
	path.arc(0, 0, radius * size, 0, Math.PI * 2);
};

/** The first shapes of SHAPES, in the same order. A full block has no symbol. All others are drawn as they look from above. */
const SHAPE_DRAWINGS: (Drawing | null)[] = [
	null,
	(path, size) => {
		line(path, size, 0, 0.3, 0, -0.28);
		line(path, size, -0.18, -0.08, 0, -0.28, 0.18, -0.08);
	},
	(path, size) => {
		for (const y of [-0.25, 0, 0.25]) line(path, size, -0.32, y, 0.32, y);
		line(path, size, 0, 0.32, 0, -0.36);
	},
	(path, size) => circle(path, size, 0.2),
	(path, size) => line(path, size, -0.38, 0.38, 0.38, -0.38),
	// The plan draws a plate as a thin bar, and needs no symbol on it.
	null,
];

const FITTING_DRAWINGS: Record<string, Drawing> = {
	door: (path, size) => box(path, size, -0.4, -0.1, 0.8, 0.2),
	hatch: (path, size) => {
		box(path, size, -0.32, -0.32, 0.64, 0.64);
		line(path, size, -0.32, -0.32, 0.32, 0.32);
	},
	ladder: (path, size) => {
		for (const y of [-0.3, -0.1, 0.1, 0.3]) line(path, size, -0.2, y, 0.2, y);
		for (const x of [-0.2, 0.2]) line(path, size, x, -0.4, x, 0.4);
	},
	storage: (path, size) => {
		box(path, size, -0.3, -0.25, 0.6, 0.5);
		line(path, size, -0.3, -0.05, 0.3, -0.05);
	},
	workstation: (path, size) => {
		circle(path, size, 0.22);
		line(path, size, -0.36, 0, 0.36, 0);
		line(path, size, 0, -0.36, 0, 0.36);
	},
	bed: (path, size) => {
		box(path, size, -0.28, -0.38, 0.56, 0.76);
		line(path, size, -0.28, -0.12, 0.28, -0.12);
	},
	spikes: (path, size) => {
		for (const x of [-0.22, 0.22]) line(path, size, x - 0.17, 0.26, x, -0.26, x + 0.17, 0.26);
	},
	turret: (path, size) => {
		circle(path, size, 0.2);
		line(path, size, 0, -0.2, 0, -0.42);
	},
	'dart-trap': (path, size) => {
		box(path, size, -0.3, 0, 0.6, 0.3);
		for (const x of [-0.2, 0, 0.2]) line(path, size, x, 0, x, -0.36);
	},
	'blade-trap': (path, size) => {
		line(path, size, -0.34, -0.34, 0.34, 0.34);
		line(path, size, 0.34, -0.34, -0.34, 0.34);
		circle(path, size, 0.12);
	},
	'electric-fence': (path, size) => line(path, size, 0.1, -0.38, -0.16, 0.04, 0.14, -0.04, -0.1, 0.38),
	generator: (path, size) => {
		box(path, size, -0.34, -0.26, 0.68, 0.52);
		line(path, size, 0.05, -0.18, -0.1, 0.02, 0.1, -0.02, -0.05, 0.18);
	},
	battery: (path, size) => {
		box(path, size, -0.34, -0.18, 0.68, 0.42);
		line(path, size, -0.18, -0.18, -0.18, -0.3);
		line(path, size, 0.18, -0.18, 0.18, -0.3);
	},
	relay: (path, size) => {
		circle(path, size, 0.1);
		circle(path, size, 0.26);
	},
	torch: (path, size) => {
		circle(path, size, 0.12);
		line(path, size, 0, -0.12, 0, -0.4);
	},
	campfire: (path, size) => {
		circle(path, size, 0.28);
		line(path, size, -0.14, 0.12, 0, -0.18, 0.14, 0.12);
	},
	forge: (path, size) => {
		box(path, size, -0.34, -0.28, 0.68, 0.56);
		circle(path, size, 0.12);
	},
	workbench: (path, size) => {
		box(path, size, -0.38, -0.24, 0.76, 0.48);
		line(path, size, -0.38, -0.08, 0.38, -0.08);
	},
	chemistry: (path, size) => {
		box(path, size, -0.36, -0.26, 0.72, 0.52);
		circle(path, size, 0.1);
	},
	mixer: (path, size) => {
		circle(path, size, 0.3);
		line(path, size, -0.2, -0.2, 0.2, 0.2);
	},
	'land-claim': (path, size) => {
		box(path, size, -0.3, -0.3, 0.6, 0.6);
		line(path, size, -0.12, 0.18, -0.12, -0.18, 0.16, -0.06, -0.12, 0.04);
	},
	table: (path, size) => box(path, size, -0.38, -0.32, 0.76, 0.64),
	chair: (path, size) => {
		box(path, size, -0.2, -0.2, 0.4, 0.4);
		line(path, size, -0.24, -0.26, 0.24, -0.26);
	},
	picture: (path, size) => box(path, size, -0.36, -0.44, 0.72, 0.14),
	flag: (path, size) => line(path, size, -0.4, -0.42, 0.4, -0.42, 0.4, -0.26, -0.4, -0.26),
	planter: (path, size) => {
		box(path, size, -0.36, -0.22, 0.72, 0.44);
		line(path, size, -0.16, 0, 0.16, 0);
	},
	light: (path, size) => {
		circle(path, size, 0.16);
		for (const [x, y] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) line(path, size, x * 0.24, y * 0.24, x * 0.38, y * 0.38);
	},
};

/** True for a block with a symbol of its own: one of the first shapes that stands upright. */
export const hasSymbol = (cell: number): boolean => shapeOf(cell) === 0 || (shapeOf(cell) < SHAPE_DRAWINGS.length && tiltOf(cell) === 0);

const DARK_INK = '#1c211b';
const LIGHT_INK = '#ffffff';

/** Draws the symbol of a cell in a square, turned with the plan. */
export function drawSymbol(context: CanvasRenderingContext2D, cell: number, x: number, y: number, size: number, viewTurn: number) {
	const drawing = isBlock(cell) ? SHAPE_DRAWINGS[shapeOf(cell)] : FITTING_DRAWINGS[FITTINGS[fittingOf(cell)].id];
	if (!drawing || size < 7) return;
	context.save();
	context.translate(x + size / 2, y + size / 2);
	context.rotate(((turnOf(cell) + viewTurn) * Math.PI) / 2);
	context.strokeStyle = isBlock(cell) ? DARK_INK : LIGHT_INK;
	context.lineWidth = Math.max(1, size * 0.07);
	context.lineJoin = 'round';
	context.beginPath();
	drawing(context, size);
	context.stroke();
	context.restore();
}
