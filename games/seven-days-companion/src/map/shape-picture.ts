// A small picture of a block, seen from the front, the right and above. The 3D view starts from the same side.
import { dot, formOf } from '../engine/orient.ts';
import type { Side } from '../engine/orient.ts';
import type { Point } from '../engine/solids.ts';
import { INK, shaded, tracePolygon } from './ink.ts';

/** To the eye. */
const TO_EYE: Point = [0.53, 0.72, 0.45];
const RIGHT: Point = [0.8, -0.6, 0];
const UP: Point = [-0.27, -0.36, 0.89];
/** How large a cell is in the picture, so that all its corners fit. */
const CELL_SIZE = 0.62;

const distanceOf = ({ points }: Side): number => points.reduce((sum, point) => sum + dot(point, TO_EYE), 0) / points.length;
const lightOn = ({ normal }: Side): number => 0.66 + 0.4 * Math.max(0, normal[2]) + 0.16 * Math.max(0, normal[1]);

/** For earth, which has no material. */
export const EARTH_COLOR = '#a98658';

export function drawShape(context: CanvasRenderingContext2D, cell: number, size: number, color: string) {
	const scale = size * CELL_SIZE;
	const place = (point: Point): readonly [number, number] => {
		const fromMiddle: Point = [point[0] - 0.5, point[1] - 0.5, point[2] - 0.5];
		return [size / 2 + dot(fromMiddle, RIGHT) * scale, size / 2 - dot(fromMiddle, UP) * scale];
	};
	// The floor of the cell tells how much of it the shape fills.
	tracePolygon(context, ([[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0]] as Point[]).map(place));
	context.fillStyle = 'rgb(20 24 20 / 0.16)';
	context.fill();

	const sides = formOf(cell).solids.flatMap((solid) => solid.sides.filter((side) => dot(side.normal, TO_EYE) > 0.01).map((side) => ({ side, shade: solid.shade })));
	sides.sort((a, b) => distanceOf(a.side) - distanceOf(b.side));
	context.lineJoin = 'round';
	context.strokeStyle = INK;
	context.lineWidth = Math.max(1, size * 0.032);
	for (const { side, shade } of sides) {
		tracePolygon(context, side.points.map(place));
		context.fillStyle = shaded(color, lightOn(side) * shade);
		context.fill();
		context.stroke();
	}
}
