// Draws the blocks in the well, and the cleared blocks while they hop and fall.

import { tuning } from '../feel/tuning.js';
import { BLINK_EVERY, BLINK_TIME } from './sprites/block-sprites.js';
import { drawGem } from './draw-gem.js';
import { drawPowerIcon } from './power-icons.js';
import { previewClear, drawMatchMark } from './ghost.js';

const motion = tuning.motion;
const GOLDEN_RATIO_PART = 0.618034; // spreads the blinks of the faces out evenly

/** The image of a block. A face blinks once every BLINK_EVERY seconds, each at its own moment. */
export function blockImage(view, block, color = block.color) {
	const { sprites } = view;
	if (sprites.blink.length) {
		const blinkMoment = ((block.id * GOLDEN_RATIO_PART) % 1) * BLINK_EVERY;
		if ((view.time + blinkMoment) % BLINK_EVERY < BLINK_TIME) return sprites.blink[color];
	}
	return sprites.plain[color];
}

/** Draws one block at cell (x, y), squashed by (sx, sy) and turned by rot. */
function drawBlockAt(view, block, x, y, { sx = 1, sy = 1, rot = 0 } = {}) {
	const { ctx, cell } = view;
	const centerX = view.boardX + (x + 0.5) * cell;
	const top = view.boardY + y * cell;
	const w = cell * sx;
	const h = cell * sy;
	if (block.isBomb) {
		drawPowerIcon(ctx, 'bomb', centerX, top + cell / 2, cell * 0.95, view.theme.text);
		return;
	}
	const image = blockImage(view, block);
	if (!rot) {
		// A squashed block keeps its top edge against the ceiling.
		ctx.drawImage(image, centerX - w / 2, top, w, h);
		if (block.hasGem) drawGem(ctx, centerX - cell / 2, top + (h - cell) / 2, cell);
		return;
	}
	ctx.save();
	ctx.translate(centerX, top + cell / 2);
	ctx.rotate(rot);
	ctx.drawImage(image, -w / 2, -h / 2, w, h);
	ctx.restore();
}

/** Every block on the board. Blocks that would clear show a mark. Blocks in the air draw on top. */
export function drawBlocks(view) {
	const { game } = view;
	const willClear = previewClear(view).cells;
	const flying = [];
	for (let index = 0; index < game.grid.length; index++) {
		const block = game.grid[index];
		if (!block) continue;
		const visual = view.blockVisuals.get(block.id);
		if (!visual || visual.delay > 0) continue;
		if (visual.fly) {
			flying.push([block, visual]);
			continue;
		}
		drawBlockVisual(view, block, visual);
		if (willClear.has(index)) drawMatchMark(view, visual.x, visual.y);
	}
	for (const [block, visual] of flying) drawBlockVisual(view, block, visual);
}

function drawBlockVisual(view, block, visual) {
	drawBlockAt(view, block, visual.x + (visual.jx || 0), visual.y + (visual.jy || 0), { sx: visual.sx, sy: visual.sy, rot: visual.rot || 0 });
}

/** A cleared block hops up and left, then falls and turns while it shrinks. A face gets bigger for a moment. */
export function drawDying(view) {
	const { ctx, cell } = view;
	const growOnHop = view.style === 'faces' ? 0.3 : motion.clearGrow;
	for (const dying of view.dying) {
		if (dying.delay > 0) {
			drawBlockAt(view, dying.block, dying.x, dying.y);
			continue;
		}
		const { dx, dy, scale, rot, alpha } = clearPose(dying.t, growOnHop);
		const center = view.cellCenter(dying.x, dying.y);
		const size = cell * scale;
		ctx.save();
		ctx.globalAlpha = alpha;
		ctx.translate(center.x + dx, center.y + dy);
		ctx.rotate(rot);
		if (dying.block.isBomb) drawPowerIcon(ctx, 'bomb', 0, 0, size, view.theme.text);
		else ctx.drawImage(blockImage(view, dying.block), -size / 2, -size / 2, size, size);
		if (dying.block.hasGem) drawGem(ctx, -size / 2, -size / 2, size);
		ctx.restore();
	}
}

/**
 * Where a clearing block is after `t` seconds: the hop, then the fall.
 * Returns the offset in pixels, the size, the turn and how visible it is.
 * The shop's motion preview uses the same steps.
 */
export function clearPose(t, growOnHop, motionValues = motion, pixelScale = 1) {
	const progress = Math.min(1, t / Math.max(0.01, motionValues.clearTime));
	const hopPart = Math.min(0.95, Math.max(0.01, motionValues.hopPart));
	const hop = motionValues.hopSize * pixelScale;
	const biggest = 1 + growOnHop;
	if (progress < hopPart) {
		const u = progress / hopPart;
		return { dx: -hop * u, dy: -hop * u, scale: 1 + (biggest - 1) * u, rot: 0, alpha: 1 };
	}
	const u = (progress - hopPart) / (1 - hopPart);
	const fall = Math.pow(u, motionValues.fallEase);
	return {
		dx: -hop + hop * fall,
		dy: -hop + motionValues.fallSize * pixelScale * fall,
		scale: biggest - (biggest - motionValues.clearEnd) * fall,
		rot: motionValues.fallSpin * fall,
		alpha: 1 - fall,
	};
}
