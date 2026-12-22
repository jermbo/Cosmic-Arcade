// The gem of Kerblam: it sits in the middle of a block, and pays Plunks when the block clears.

const GEM_SIZE = 0.27; // from the middle of the block to a tip, in blocks
const OUTLINE = [[-0.6, -0.8], [0.6, -0.8], [1.1, -0.15], [0, 1.1], [-1.1, -0.15]];
const DARK_SIDE = [[0.6, -0.8], [1.1, -0.15], [0, 1.1], [0.35, -0.15]];

/** A gem in the middle of a block at (x, y), for a block `size` pixels wide. */
export function drawGem(ctx, x, y, size) {
	const gem = { x: x + size / 2, y: y + size / 2, size: size * GEM_SIZE };
	ctx.fillStyle = '#ffffff';
	tracePoints(ctx, gem, OUTLINE);
	ctx.fill();
	ctx.fillStyle = '#a9e4ff';
	tracePoints(ctx, gem, DARK_SIDE);
	ctx.fill();
	ctx.strokeStyle = '#111111';
	ctx.lineWidth = Math.max(1.2, size * 0.05);
	ctx.lineJoin = 'round';
	tracePoints(ctx, gem, OUTLINE);
	ctx.stroke();
}

function tracePoints(ctx, gem, points) {
	const [first, ...rest] = points.map(([dx, dy]) => [gem.x + dx * gem.size, gem.y + dy * gem.size]);
	ctx.beginPath();
	ctx.moveTo(...first);
	for (const point of rest) ctx.lineTo(...point);
	ctx.closePath();
}
