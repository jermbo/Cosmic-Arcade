// Small helpers for drawing forms on a 2D canvas.
export const INK = '#1c211b';

/** Makes a color like #c98d4e darker (below 1) or lighter (above 1). */
export function shaded(color: string, light: number): string {
	const parts = [1, 3, 5].map((at) => Math.max(0, Math.min(255, Math.round(parseInt(color.slice(at, at + 2), 16) * light))));
	return `rgb(${parts.join(' ')})`;
}

/** Mixes two colors like #c98d4e. 0 gives the first one, and 1 the second. */
export function mixed(color: string, other: string, part: number): string {
	const at = (text: string, start: number) => parseInt(text.slice(start, start + 2), 16);
	return `#${[1, 3, 5].map((start) => Math.round(at(color, start) + (at(other, start) - at(color, start)) * part).toString(16).padStart(2, '0')).join('')}`;
}

export function tracePolygon(context: CanvasRenderingContext2D, points: readonly (readonly [number, number])[]) {
	context.beginPath();
	points.forEach(([x, y], at) => (at ? context.lineTo(x, y) : context.moveTo(x, y)));
	context.closePath();
}
