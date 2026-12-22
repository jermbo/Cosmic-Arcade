/** Makes SVG paths with soft corners, for the charms and the app icons. */

type Point = [x: number, y: number];

const round = (value: number) => Math.round(value * 10) / 10;

/** A closed shape through the points. `softness` 0 is sharp, 0.5 is as round as it gets. */
function softPath(points: Point[], softness: number): string {
	const toward = ([fromX, fromY]: Point, [toX, toY]: Point): Point => [round(fromX + (toX - fromX) * softness), round(fromY + (toY - fromY) * softness)];
	const corners = points.map((corner, index) => {
		const before = points.at(index - 1)!;
		const after = points[(index + 1) % points.length];
		return `${toward(corner, before).join(' ')} Q ${corner.map(round).join(' ')} ${toward(corner, after).join(' ')}`;
	});
	return `M ${corners.join(' L ')} Z`;
}

/** A star or a sun: `tips` points at `outer`, with dips at `inner` between them. */
export function starPath(tips: number, outer: number, inner: number, softness: number, center: Point = [50, 50]): string {
	const points = Array.from({ length: tips * 2 }, (_, index): Point => {
		const angle = (Math.PI * index) / tips - Math.PI / 2;
		const reach = index % 2 ? inner : outer;
		return [center[0] + Math.cos(angle) * reach, center[1] + Math.sin(angle) * reach];
	});
	return softPath(points, softness);
}

export const circlePath = (x: number, y: number, radius: number) =>
	`M ${x - radius} ${y} A ${radius} ${radius} 0 1 1 ${x + radius} ${y} A ${radius} ${radius} 0 1 1 ${x - radius} ${y} Z`;

export const SUN = starPath(10, 46, 34, 0.3);
export const STAR = starPath(5, 49, 27, 0.26, [50, 53]);
export const CLOUD = 'M 25 76 C 5 76 2 51 19 47 C 16 26 40 18 51 32 C 64 20 85 31 81 49 C 99 52 96 76 78 76 Z';
export const ROCKET = 'M 50 3 C 69 17 74 42 67 70 Q 66 74 62 74 L 38 74 Q 34 74 33 70 C 26 42 31 17 50 3 Z';
export const ROCKET_FINS = 'M 32 48 C 20 54 16 66 18 80 Q 19 84 23 82 L 36 73 Z M 68 48 C 80 54 84 66 82 80 Q 81 84 77 82 L 64 73 Z';
export const ROCKET_FLAME = 'M 40 74 C 39 86 45 92 50 98 C 55 92 61 86 60 74 Z';
export const SAUCER = 'M 4 60 C 4 46 30 42 50 42 C 70 42 96 46 96 60 C 96 74 70 80 50 80 C 30 80 4 74 4 60 Z';
export const DOME = 'M 25 50 C 25 14 75 14 75 50 C 75 58 25 58 25 50 Z';

/** The lit part of a moon of `radius` around 0 0. `lit` goes from 0 (new) to 1 (full). */
export function moonPhasePath(lit: number, radius: number): string {
	const bulge = round(radius * Math.abs(1 - 2 * lit));
	const side = lit < 0.5 ? 0 : 1;
	return `M 0 ${-radius} A ${radius} ${radius} 0 0 1 0 ${radius} A ${bulge} ${radius} 0 0 ${side} 0 ${-radius} Z`;
}
