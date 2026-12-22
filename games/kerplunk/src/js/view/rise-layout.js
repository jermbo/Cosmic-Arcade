// Where everything goes in Rise: the well on the left, and beside it the next piece and the power-ups.
// The buttons are under the canvas, in the page (see input/rise-controls.js).

import { SLOT_SIDE_ROOM } from './draw-tray.js';

const PAGE_PADDING = 14;
const MAX_CELL = 44;
const MIN_CELL = 12;
const WELL_MARGIN = 0.4; // cells of room around the well
const SIDE_CELLS = 2.9; // the width of the column beside the well, in cells
const SIDE_GAP = 0.5;
const NEXT_HEIGHT = 2.8;
const LABEL_ROOM = 0.7; // cells above the next piece for its label

export function computeRiseLayout({ width, height, cols, rows, shadowOffset }) {
	const cellByWidth = (width - PAGE_PADDING * 2) / (cols + WELL_MARGIN + SIDE_GAP + SIDE_CELLS);
	const cellByHeight = (height - PAGE_PADDING * 2) / (rows + WELL_MARGIN);
	const cell = Math.max(MIN_CELL, Math.floor(Math.min(cellByWidth, cellByHeight, MAX_CELL)));
	const boardW = cell * cols;
	const boardH = cell * rows;
	const totalW = boardW + cell * (SIDE_GAP + SIDE_CELLS);
	const boardX = Math.round((width - totalW) / 2);
	const boardY = Math.round((height - boardH) / 2);
	const sideX = boardX + boardW + cell * SIDE_GAP;
	const sideW = cell * SIDE_CELLS;
	const nextY = boardY + cell * LABEL_ROOM;
	// The tray draws its card inside the slot. This slot is wider, so the card lines up with the power-ups.
	const slots = [{ x: sideX - SLOT_SIDE_ROOM, y: nextY, w: sideW + SLOT_SIDE_ROOM * 2 + shadowOffset, h: cell * NEXT_HEIGHT }];
	const bar = { x: sideX, y: nextY + cell * (NEXT_HEIGHT + 0.7), w: sideW, h: cell * 1.45, isColumn: true };
	return { cell, boardX, boardY, boardW, boardH, bar, slots, trayCell: cell * 0.58 };
}
