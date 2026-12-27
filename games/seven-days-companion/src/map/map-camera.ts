// Where the plan is on the canvas: zoom, pan, and which side is up.
export interface Place {
	x: number;
	y: number;
}

/** An area of the plan, with its last column and row. */
export interface PlanBox {
	x0: number;
	y0: number;
	x1: number;
	y1: number;
}

const MARGIN = 12;
/** Free blocks around a part that fills the screen. */
const ROOM_AROUND = 1.5;
const MAX_CELL = 72;
const MAX_FITTED_CELL = 40;

export class MapCamera {
	width = 1;
	height = 1;
	/** The width of one block in pixels. */
	cell = 16;
	/** How many quarter turns to the right the plan has. */
	turn = 0;
	private left = 0;
	private top = 0;
	private plotSize = 31;
	/** What the plan shows as large as it can, until the player moves it. */
	private target: PlanBox | 'plot' | null = 'plot';
	/** Room for the buttons on top of the plan. */
	private roomOnTop = 0;

	setCanvas(width: number, height: number, roomOnTop = 0) {
		if (!width || !height || (width === this.width && height === this.height && roomOnTop === this.roomOnTop)) return;
		this.left += (width - this.width) / 2;
		this.top += (height - this.height) / 2;
		this.width = width;
		this.height = height;
		this.roomOnTop = roomOnTop;
		this.fitAgain();
	}

	setPlot(size: number, turn: number) {
		if (size === this.plotSize && turn === this.turn) return;
		this.plotSize = size;
		this.turn = turn;
		this.target ??= 'plot';
		this.fitAgain();
	}

	/** Shows the whole plot. */
	fit() {
		this.target = 'plot';
		this.fitAgain();
	}

	/** Shows a part of the plot as large as it can. */
	fitTo(box: PlanBox) {
		this.target = box;
		this.fitAgain();
	}

	private fitAgain() {
		if (!this.target) return;
		const last = this.plotSize - 1;
		const box = this.target === 'plot' ? { x0: 0, y0: 0, x1: last, y1: last } : this.target;
		const room = this.target === 'plot' ? 0 : ROOM_AROUND;
		const a = this.toView(box.x0, box.y0);
		const b = this.toView(box.x1, box.y1);
		const [u0, v0] = [Math.min(a.x, b.x) - room, Math.min(a.y, b.y) - room];
		const [u1, v1] = [Math.max(a.x, b.x) + 1 + room, Math.max(a.y, b.y) + 1 + room];
		const height = this.height - this.roomOnTop;
		this.cell = Math.max(this.smallestCell(), Math.min(MAX_FITTED_CELL, (this.width - MARGIN * 2) / (u1 - u0), (height - MARGIN * 2) / (v1 - v0)));
		this.left = this.width / 2 - ((u0 + u1) / 2) * this.cell;
		this.top = this.roomOnTop + height / 2 - ((v0 + v1) / 2) * this.cell;
	}

	private smallestCell(): number {
		return Math.max(2, (Math.min(this.width, this.height - this.roomOnTop) - MARGIN * 2) / this.plotSize);
	}

	pan(dx: number, dy: number) {
		this.left += dx;
		this.top += dy;
		this.keepInSight();
	}

	/** Zooms and keeps the point under the finger in its place. */
	zoomAt(x: number, y: number, factor: number) {
		const cell = Math.min(MAX_CELL, Math.max(this.smallestCell() * 0.8, this.cell * factor));
		this.left = x - ((x - this.left) / this.cell) * cell;
		this.top = y - ((y - this.top) / this.cell) * cell;
		this.cell = cell;
		this.keepInSight();
	}

	zoom(factor: number) {
		this.zoomAt(this.width / 2, this.height / 2, factor);
	}

	/** A part of the plot always stays on the canvas. */
	private keepInSight() {
		const plot = this.cell * this.plotSize;
		const keep = Math.min(80, plot / 2);
		this.left = Math.min(this.width - keep, Math.max(keep - plot, this.left));
		this.top = Math.min(this.height - keep, Math.max(keep - plot, this.top));
		this.target = null;
	}

	/** From the plan to the turned plan. */
	toView(x: number, y: number): Place {
		const last = this.plotSize - 1;
		return [{ x, y }, { x: last - y, y: x }, { x: last - x, y: last - y }, { x: y, y: last - x }][this.turn];
	}

	private fromView(u: number, v: number): Place {
		const last = this.plotSize - 1;
		return [{ x: u, y: v }, { x: v, y: last - u }, { x: last - u, y: last - v }, { x: last - v, y: u }][this.turn];
	}

	/** The top left corner of a block on the canvas. */
	toCanvas(x: number, y: number): Place {
		const view = this.toView(x, y);
		return { x: this.left + view.x * this.cell, y: this.top + view.y * this.cell };
	}

	/** The block at a point of the canvas. Null outside the plot. */
	toPlan(px: number, py: number): Place | null {
		const u = Math.floor((px - this.left) / this.cell);
		const v = Math.floor((py - this.top) / this.cell);
		return u < 0 || v < 0 || u >= this.plotSize || v >= this.plotSize ? null : this.fromView(u, v);
	}
}
