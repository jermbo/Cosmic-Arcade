// A block as you see it from right above: high parts are light, low parts are dark, and an arrow goes up a slope.
import { formOf } from '../engine/orient.ts';
import type { Side } from '../engine/orient.ts';
import { INK, shaded, tracePolygon } from './ink.ts';

const SEEN = 0.01;
const FLAT = 0.99;
/** The size of the smallest slope that gets an arrow, in parts of a cell. */
const ARROW_AREA = 0.2;
/** The outline would cover a part that is thinner than this many pixels, so it gets none. */
const THIN = 6;
/** The rest of the cell gets a little of the color, so thin bars stay in sight. */
const CELL_TINT = 0.28;

const heightOf = ({ points }: Side): number => points.reduce((sum, point) => sum + point[2], 0) / points.length;

/** Draws in a square from 0 to `size`. The canvas is moved and turned already. */
export function drawFromAbove(context: CanvasRenderingContext2D, cell: number, size: number, color: string) {
	const form = formOf(cell);
	const tops = form.solids.flatMap(({ sides }) => sides.filter((side) => side.normal[2] > SEEN)).sort((a, b) => heightOf(a) - heightOf(b));
	context.fillStyle = color;
	context.globalAlpha = CELL_TINT;
	context.fillRect(0, 0, size, size);
	context.globalAlpha = 1;
	context.lineJoin = 'round';
	context.lineWidth = size < 14 ? 1 : 1.5;
	for (const side of tops) {
		tracePolygon(context, side.points.map(([x, y]) => [x * size, y * size] as const));
		context.fillStyle = shaded(color, 0.55 + 0.45 * heightOf(side));
		context.fill();
		if (side.isPlain || thicknessOf(side) * size < THIN) continue;
		context.strokeStyle = INK;
		context.stroke();
	}
	if (size < 9) return;
	const slope = tops.find((side) => side.normal[2] < FLAT && areaOf(side) > ARROW_AREA);
	if (slope) drawArrow(context, slope, size);
	else if (isHidden(tops)) drawHiddenMark(context, size);
}

function areaOf({ points }: Side): number {
	return Math.abs(points.reduce((sum, [x, y], at) => {
		const [nextX, nextY] = points[(at + 1) % points.length];
		return sum + x * nextY - nextX * y;
	}, 0)) / 2;
}

/** How wide a face is across its longest edge. */
function thicknessOf(side: Side): number {
	const { points } = side;
	const longest = Math.max(...points.map(([x, y], at) => Math.hypot(points[(at + 1) % points.length][0] - x, points[(at + 1) % points.length][1] - y)));
	return longest ? areaOf(side) / longest : 0;
}

/** The arrow goes up the slope. */
function drawArrow(context: CanvasRenderingContext2D, { normal, points }: Side, size: number) {
	const middle = [0, 1].map((axis) => (points.reduce((sum, point) => sum + point[axis], 0) / points.length) * size);
	const length = size * 0.24;
	context.save();
	context.translate(middle[0], middle[1]);
	context.rotate(Math.atan2(-normal[1], -normal[0]));
	context.beginPath();
	context.moveTo(-length, 0);
	context.lineTo(length, 0);
	context.moveTo(length * 0.35, -length * 0.6);
	context.lineTo(length, 0);
	context.lineTo(length * 0.35, length * 0.6);
	context.strokeStyle = INK;
	context.lineWidth = Math.max(1, size * 0.07);
	context.stroke();
	context.restore();
}

/** From above, an upside-down ramp looks like a full block. */
const isHidden = (tops: Side[]): boolean => tops.some((side) => side.normal[2] > FLAT && heightOf(side) > FLAT && areaOf(side) > FLAT);

function drawHiddenMark(context: CanvasRenderingContext2D, size: number) {
	const edge = size * 0.24;
	context.strokeStyle = INK;
	context.lineWidth = Math.max(1, size * 0.06);
	context.setLineDash([size * 0.12, size * 0.1]);
	context.strokeRect(edge, edge, size - edge * 2, size - edge * 2);
	context.setLineDash([]);
}
