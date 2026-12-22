// The ghost: see-through blocks that show where the active piece would go, and a mark on each block that would clear.
// The active piece is the one in the player's hand, or the one the keyboard has selected.

import { roundRect, pulse, DANGER_RED } from './canvas-shapes.js';

const NOTHING_CLEARS = { key: '', cells: new Set(), ghost: new Set() };

/** The active piece and its place: { piece, col, row?, valid }. Null when there is none. */
function activeTarget(view) {
	const { drag, keyCursor, game, gameView } = view;
	if (drag) return drag.moved && drag.geometry?.over ? { piece: drag.piece, ...drag.geometry } : null;
	const piece = keyCursor && game.pieces[keyCursor.slot];
	return piece ? { piece, ...gameView.keyPlace(game, piece, keyCursor) } : null;
}

/**
 * What would clear if the active piece went in now: { cells, ghost }. cells holds cell indexes, and ghost
 * holds the "x,y" of each ghost block that gets a mark. The answer is kept until the piece, its place or the board changes.
 */
export function previewClear(view) {
	const target = activeTarget(view);
	if (!target?.valid) return NOTHING_CLEARS;
	const key = `${target.piece.id}:${target.col}:${target.row}:${view.game.tick}`;
	if (view.previewCache.key !== key) view.previewCache = { key, ...view.gameView.preview(view.game, target) };
	return view.previewCache;
}

/** The ghost of the active piece, in the way of the game. */
export function drawGhost(view) {
	const target = activeTarget(view);
	if (target) view.gameView.drawGhost(view, target);
}

/** See-through blocks with a moving dashed outline where each block of the piece would rest. */
export function drawGhostBlocks(view, target) {
	const { ctx, cell, game, theme } = view;
	const { ghost } = previewClear(view);
	for (const rest of view.gameView.restingCells(game, target)) {
		const x = view.boardX + rest.x * cell;
		const y = view.boardY + rest.y * cell;
		ctx.globalAlpha = 0.4;
		ctx.drawImage(view.sprites.plain[rest.cell.color], x, y, cell, cell);
		ctx.globalAlpha = 1;
		ctx.setLineDash([cell * 0.14, cell * 0.1]);
		ctx.lineDashOffset = -view.time * cell * 0.6;
		ctx.strokeStyle = target.valid ? theme.ink : DANGER_RED;
		ctx.lineWidth = 2;
		roundRect(ctx, x + 3, y + 3, cell - 6, cell - 6, cell * 0.08);
		ctx.stroke();
		ctx.setLineDash([]);
		if (ghost.has(`${rest.x},${rest.y}`)) drawMatchMark(view, rest.x, rest.y);
	}
}

/** A pulsing outline on a block that would clear if the active piece went in now. */
export function drawMatchMark(view, x, y) {
	const { ctx, cell, theme } = view;
	ctx.globalAlpha = 0.55 + pulse(view.time, 9) * 0.45;
	ctx.strokeStyle = theme.dark ? theme.ink : theme.blockInk;
	ctx.lineWidth = Math.max(2.5, cell * 0.09);
	roundRect(ctx, view.boardX + x * cell + 1, view.boardY + y * cell + 1, cell - 2, cell - 2, cell * 0.08);
	ctx.stroke();
	ctx.globalAlpha = 1;
}
