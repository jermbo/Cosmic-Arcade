/** A drawing is a list of strokes on a page of 800 by 1000. It stays sharp at any size. */

export const PAGE_W = 800;
export const PAGE_H = 1000;

export const TOOLS = ['pencil', 'marker', 'eraser'] as const;
export type Tool = (typeof TOOLS)[number];

export interface Stroke {
	tool: Tool;
	color: string;
	size: number;
	/** x and y in turn. */
	pts: number[];
}

export const PENCIL_COLOR = '#35323d';
export const MARKER_COLORS = ['#e4572e', '#f2a31b', '#f4d35e', '#3a9d6a', '#2e6fdb', '#8a4fbf', '#f08aa8', '#8a5a36', '#35323d'];
export const SIZES: Record<Tool, number[]> = { pencil: [3, 6, 11], marker: [14, 28, 52], eraser: [24, 48, 96] };

export const isStroke = (x: unknown): x is Stroke => {
	const s = x as Stroke;
	return (
		!!s &&
		TOOLS.includes(s.tool) &&
		typeof s.color === 'string' &&
		Number.isFinite(s.size) &&
		Array.isArray(s.pts) &&
		s.pts.length >= 2 &&
		s.pts.length % 2 === 0 &&
		s.pts.every((n) => Number.isFinite(n))
	);
};

export function drawStroke(ctx: CanvasRenderingContext2D, s: Stroke) {
	ctx.save();
	ctx.globalCompositeOperation = s.tool === 'eraser' ? 'destination-out' : 'source-over';
	ctx.globalAlpha = s.tool === 'marker' ? 0.82 : 1;
	ctx.strokeStyle = s.color;
	ctx.lineWidth = s.size;
	ctx.lineCap = 'round';
	ctx.lineJoin = 'round';
	const p = s.pts;
	ctx.beginPath();
	ctx.moveTo(p[0], p[1]);
	// A single tap makes a dot. Longer strokes bend through the middle of each step.
	if (p.length === 2) ctx.lineTo(p[0] + 0.01, p[1]);
	for (let i = 2; i < p.length - 2; i += 2) ctx.quadraticCurveTo(p[i], p[i + 1], (p[i] + p[i + 2]) / 2, (p[i + 1] + p[i + 3]) / 2);
	if (p.length > 2) ctx.lineTo(p[p.length - 2], p[p.length - 1]);
	ctx.stroke();
	ctx.restore();
}

export function drawStrokes(ctx: CanvasRenderingContext2D, strokes: Stroke[]) {
	for (const s of strokes) drawStroke(ctx, s);
}
