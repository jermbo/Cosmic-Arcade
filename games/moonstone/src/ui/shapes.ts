/** Makes SVG paths, for the stones, the moon and the app icons. */

export type Point = [x: number, y: number];

const round = (value: number) => Math.round(value * 10) / 10;
const write = ([x, y]: Point) => `${round(x)} ${round(y)}`;

export const closedPath = (points: Point[]) => `M ${points.map(write).join(' L ')} Z`;

/** A closed shape with soft corners. `softness` 0 is sharp, 0.5 is as round as it gets. */
export function softPath(points: Point[], softness: number): string {
	const toward = (from: Point, to: Point): Point => [from[0] + (to[0] - from[0]) * softness, from[1] + (to[1] - from[1]) * softness];
	const corners = points.map((corner, index) => {
		const before = points.at(index - 1)!;
		const after = points[(index + 1) % points.length];
		return `${write(toward(corner, before))} Q ${write(corner)} ${write(toward(corner, after))}`;
	});
	return `M ${corners.join(' L ')} Z`;
}

/** Points on a circle, clockwise. `from` is the angle of the first one: -90 is the top. `sweep` is how far they go around. */
export function pointsAround(count: number, radius: number, center: Point, from = -90, sweep = 360): Point[] {
	const gaps = sweep === 360 ? count : count - 1;
	return Array.from({ length: count }, (_, index): Point => {
		const angle = ((from + (sweep * index) / gaps) * Math.PI) / 180;
		return [center[0] + Math.cos(angle) * radius, center[1] + Math.sin(angle) * radius];
	});
}

/** A star: `tips` points at `outer`, with dips at `inner` between them. */
export function starPath(tips: number, outer: number, inner: number, softness: number, center: Point = [50, 50]): string {
	const outside = pointsAround(tips, outer, center);
	const inside = pointsAround(tips, inner, center, -90 + 180 / tips);
	return softPath(outside.flatMap((tip, index) => [tip, inside[index]]), softness);
}

export const circlePath = (x: number, y: number, radius: number) =>
	`M ${x - radius} ${y} A ${radius} ${radius} 0 1 1 ${x + radius} ${y} A ${radius} ${radius} 0 1 1 ${x - radius} ${y} Z`;

/** The lit part of a moon of `radius` around 0 0. `lit` goes from 0 (new) to 1 (full). */
export function moonPhasePath(lit: number, radius: number): string {
	const bulge = round(radius * Math.abs(1 - 2 * lit));
	const side = lit < 0.5 ? 0 : 1;
	return `M 0 ${-radius} A ${radius} ${radius} 0 0 1 0 ${radius} A ${bulge} ${radius} 0 0 ${side} 0 ${-radius} Z`;
}
