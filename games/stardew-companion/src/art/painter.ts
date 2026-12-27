// A tiny pixel painter. A picture is a few simple shapes on a grid of 16 by 16.
// The painter adds the dark outline, a light edge at the top left and a dark edge at the bottom right, so all pictures look like one set.

export const GRID = 16;
export type Shape = { color: string; path: string };

const INK = '#2b1a12';

export class Painter {
	private pixels: (string | null)[] = Array(GRID * GRID).fill(null);

	private put(x: number, y: number, color: string | null) {
		if (x >= 0 && y >= 0 && x < GRID && y < GRID) this.pixels[y * GRID + x] = color;
	}

	/** Fills every pixel whose middle is inside. */
	private fill(isInside: (x: number, y: number) => boolean, color: string | null) {
		for (let y = 0; y < GRID; y++) for (let x = 0; x < GRID; x++) if (isInside(x + 0.5, y + 0.5)) this.put(x, y, color);
	}

	oval(middleX: number, middleY: number, radiusX: number, radiusY: number, color: string | null): this {
		this.fill((x, y) => ((x - middleX) / radiusX) ** 2 + ((y - middleY) / radiusY) ** 2 <= 1, color);
		return this;
	}

	box(left: number, top: number, width: number, height: number, color: string | null): this {
		this.fill((x, y) => x > left && y > top && x < left + width && y < top + height, color);
		return this;
	}

	/** `points` is x, y, x, y and so on. */
	poly(points: number[], color: string | null): this {
		const count = points.length / 2;
		this.fill((x, y) => {
			let inside = false;
			for (let at = 0, last = count - 1; at < count; last = at++) {
				const [x1, y1, x2, y2] = [points[at * 2], points[at * 2 + 1], points[last * 2], points[last * 2 + 1]];
				if (y1 > y !== y2 > y && x < ((x2 - x1) * (y - y1)) / (y2 - y1) + x1) inside = !inside;
			}
			return inside;
		}, color);
		return this;
	}

	line(fromX: number, fromY: number, toX: number, toY: number, color: string | null, width = 1): this {
		const steps = Math.max(Math.abs(toX - fromX), Math.abs(toY - fromY), 1);
		for (let step = 0; step <= steps; step++) {
			const x = Math.round(fromX + ((toX - fromX) * step) / steps);
			const y = Math.round(fromY + ((toY - fromY) * step) / steps);
			for (let right = 0; right < width; right++) for (let down = 0; down < width; down++) this.put(x + right, y + down, color);
		}
		return this;
	}

	/** Single pixels: x, y, x, y and so on. */
	dots(color: string | null, ...points: number[]): this {
		for (let at = 0; at < points.length; at += 2) this.put(Math.floor(points[at]), Math.floor(points[at + 1]), color);
		return this;
	}

	/** The finished picture, as one path for each color. */
	finish(): Shape[] {
		const at = (x: number, y: number) => (x < 0 || y < 0 || x >= GRID || y >= GRID ? null : this.pixels[y * GRID + x]);
		const paths = new Map<string, string>();
		for (let y = 0; y < GRID; y++) {
			let run = { color: null as string | null, from: 0 };
			for (let x = 0; x <= GRID; x++) {
				const color = x < GRID ? finalColor(at, x, y) : null;
				if (color === run.color) continue;
				if (run.color) paths.set(run.color, `${paths.get(run.color) ?? ''}M${run.from} ${y}h${x - run.from}v1h-${x - run.from}z`);
				run = { color, from: x };
			}
		}
		return [...paths].map(([color, path]) => ({ color, path }));
	}
}

function finalColor(at: (x: number, y: number) => string | null, x: number, y: number): string | null {
	const own = at(x, y);
	if (!own) return at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1) ? INK : null;
	if (!at(x + 1, y) || !at(x, y + 1)) return mix(own, '#2b1a3a', 0.28);
	if (!at(x - 1, y) || !at(x, y - 1)) return mix(own, '#fffbe6', 0.35);
	return own;
}

export function mix(from: string, to: string, share: number): string {
	const part = (hex: string, at: number) => parseInt(hex.slice(at, at + 2), 16);
	return `#${[1, 3, 5].map((at) => Math.round(part(from, at) + (part(to, at) - part(from, at)) * share).toString(16).padStart(2, '0')).join('')}`;
}
