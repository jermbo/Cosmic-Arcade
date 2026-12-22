// The small moving pictures of Lines and Rise for the tutorial (see tutorial-pictures.js).

import { progressBetween, easeInOutQuad } from '../../view/easing.js';
import { drawGem } from '../../view/draw-lines.js';
import { drawTile, drawMiniWell, drawClearing, drawSticker, drawFinger } from './tutorial-pictures.js';

const SIZE = 22;
const COLUMNS = 5;

/** The blocks of a full row or column clear one after the other. */
function drawClearingLine(ctx, blocks, { wellX, wellY, t, from }) {
	blocks.forEach(([column, row, color], i) => {
		const progress = progressBetween(t, from + i * 0.05, from + 0.4 + i * 0.05);
		drawClearing(ctx, { color, x: wellX + column * SIZE, y: wellY + row * SIZE, size: SIZE, progress });
	});
}

function drawPoints(ctx, t, from, wellX, y) {
	const life = progressBetween(t, from, from + 1);
	if (life > 0 && life < 1) drawSticker(ctx, '+100', wellX + SIZE * 2.5, y - life * 14);
}

/** Lines: a piece of 2 is dragged into a gap, the row is full, and it clears. */
export function drawLinesPicture(ctx, time) {
	const t = time % 3;
	const wellX = 54;
	const wellY = 8;
	drawMiniWell(ctx, { x: wellX, y: wellY, cols: COLUMNS, rows: 4, size: SIZE });
	for (const [column, row, color] of [[0, 1, 3], [1, 3, 0], [4, 0, 4]]) drawTile(ctx, { color, x: wellX + column * SIZE, y: wellY + row * SIZE, size: SIZE });

	const drag = easeInOutQuad(progressBetween(t, 0.4, 1.1));
	const pieceX = wellX + 2 * SIZE;
	const pieceY = wellY + 2 * SIZE + (1 - drag) * 60;
	const row = [[0, 2, 2], [1, 2, 2], [2, 2, 1], [3, 2, 1], [4, 2, 0]];
	if (t < 1.4) {
		for (const [column, y, color] of row) if (color !== 1) drawTile(ctx, { color, x: wellX + column * SIZE, y: wellY + y * SIZE, size: SIZE });
		for (const step of [0, 1]) drawTile(ctx, { color: 1, x: pieceX + step * SIZE, y: pieceY, size: SIZE });
		if (t < 1.1) drawFinger(ctx, pieceX + SIZE, pieceY + SIZE * 1.1);
	} else drawClearingLine(ctx, row, { wellX, wellY, t, from: 1.4 });
	drawPoints(ctx, t, 1.5, wellX, wellY + 2 * SIZE);
}

/** Lines: three clears in a row, each with a bigger multiplier, and a gem in the last one. */
export function drawComboPicture(ctx, time) {
	const t = time % 3.6;
	const wellX = 54;
	const wellY = 8;
	drawMiniWell(ctx, { x: wellX, y: wellY, cols: COLUMNS, rows: 3, size: SIZE });
	[0, 1, 2].forEach((row) => {
		const from = 0.5 + row * 0.8;
		const blocks = Array.from({ length: COLUMNS }, (_, column) => [column, row, (column + row * 2) % 5]);
		if (t < from) blocks.forEach(([column, , color]) => drawTile(ctx, { color, x: wellX + column * SIZE, y: wellY + row * SIZE, size: SIZE }));
		else drawClearingLine(ctx, blocks, { wellX, wellY, t, from });
		const life = progressBetween(t, from, from + 1);
		if (life > 0 && life < 1) drawSticker(ctx, `×${row + 1}`, wellX + SIZE * 2.5, 106 - life * 12);
	});
	if (t < 2.1) drawGem(ctx, wellX + SIZE * 3, wellY + SIZE * 2, SIZE);
}

/** Rise: a bent piece turns, floats up into the gap, and the row clears. */
export function drawRisePicture(ctx, time) {
	const t = time % 3.4;
	const wellX = 54;
	const wellY = 8;
	drawMiniWell(ctx, { x: wellX, y: wellY, cols: COLUMNS, rows: 6, size: SIZE });
	const stack = [[0, 0, 2], [1, 0, 3], [3, 0, 0], [4, 0, 4]];
	// The piece points down at first. After the turns, its tip points up into the gap.
	const pointsDown = [[1, 1], [2, 1], [3, 1], [2, 2]];
	const pointsUp = [[2, 0], [1, 1], [2, 1], [3, 1]];
	const isTurned = t > 0.8;
	const lift = 3 * (1 - easeInOutQuad(progressBetween(t, 0.8, 1.6)));
	if (t < 1.9) {
		for (const [column, row, color] of stack) drawTile(ctx, { color, x: wellX + column * SIZE, y: wellY + row * SIZE, size: SIZE });
		for (const [column, row] of isTurned ? pointsUp : pointsDown) drawTile(ctx, { color: 1, x: wellX + column * SIZE, y: wellY + (row + lift) * SIZE, size: SIZE });
		return;
	}
	drawClearingLine(ctx, [...stack, [2, 0, 1]], { wellX, wellY, t, from: 1.9 });
	const up = easeInOutQuad(progressBetween(t, 2.4, 2.6));
	for (const [column, row] of pointsUp.slice(1)) drawTile(ctx, { color: 1, x: wellX + column * SIZE, y: wellY + (row - up) * SIZE, size: SIZE });
	drawPoints(ctx, t, 2, wellX, wellY + SIZE * 3);
}

const TOUCH_STEP_SECONDS = 1.5; // each touch of drawTouchPicture shows for this long

/** Rise: a finger drags the piece sideways, taps to turn it, and flicks it up. */
export function drawTouchPicture(ctx, time) {
	const wellX = 54;
	const wellY = 8;
	const step = Math.floor(time / TOUCH_STEP_SECONDS) % 3;
	const progress = easeInOutQuad(progressBetween(time % TOUCH_STEP_SECONDS, 0.3, 0.9));
	drawMiniWell(ctx, { x: wellX, y: wellY, cols: COLUMNS, rows: 6, size: SIZE });
	const [drags, taps, flicks] = [step === 0, step === 1, step === 2];
	const column = drags ? progress * 2 : 2;
	const row = flicks ? 3 * (1 - progress) : 3;
	const isTurned = flicks || (taps && progress > 0.5);
	const cells = isTurned ? [[0, 0], [1, 0], [2, 0]] : [[0, 0], [0, 1], [0, 2]];
	for (const [dx, dy] of cells) drawTile(ctx, { color: 1, x: wellX + (column + dx) * SIZE, y: wellY + (row + dy) * SIZE, size: SIZE });
	const isTouching = !taps || (progress > 0.2 && progress < 0.8);
	if (isTouching) drawFinger(ctx, wellX + (column + 0.5) * SIZE, wellY + (row + 1.6) * SIZE);
	drawSticker(ctx, ['Drag', 'Tap', 'Flick'][step], wellX + SIZE * 2.5, wellY + SIZE * 1.2);
}
