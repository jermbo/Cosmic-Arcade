// What is under a finger or the mouse. A point is { x, y } in canvas pixels.
// (The buttons of the power-up bar are in power-bar.js, and the hold card is in rise-view.js.)

const FINGER_ROOM = 1.1; // cells: on a touch screen a dragged piece floats this far above the finger
const SLOT_TOUCH_ROOM = { above: 0.3, below: 0.4 }; // cells around a tray slot that still count as a tap on it

/** The board cell under a point, or null outside the well. */
export function cellAt(view, point) {
	const x = Math.floor((point.x - view.boardX) / view.cell);
	const y = Math.floor((point.y - view.boardY) / view.cell);
	if (!view.game || x < 0 || y < 0 || x >= view.game.cols || y >= view.game.rows) return null;
	return { x, y };
}

/** The tray slot under a point, or null when there is none. */
export function slotAt(view, point) {
	const above = view.cell * SLOT_TOUCH_ROOM.above;
	const below = view.cell * SLOT_TOUCH_ROOM.below;
	const index = view.slots.findIndex(({ x, y, w, h }) => point.x >= x && point.x < x + w && point.y >= y - above && point.y < y + h + below);
	return index < 0 ? null : index;
}

/**
 * Where a dragged piece is, and where it would go: { left, top, col, row?, over, valid }.
 * over is true above the well, and valid when the piece also fits there.
 */
export function dragGeometry(view, piece, point, isTouch) {
	const { cell } = view;
	const pieceH = piece.h * cell;
	const left = point.x - (piece.w * cell) / 2;
	// On a touch screen the piece floats above the finger, so the finger does not hide it.
	const top = isTouch ? point.y - cell * FINGER_ROOM - pieceH : point.y - pieceH / 2;
	return { left, top, ...view.gameView.dragPlace(view, piece, { left, top, pointX: point.x }) };
}
