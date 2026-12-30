// Draws one layer of the base on a 2D canvas, with all that a screen wants to show on it.
import { FITTINGS, PLATE } from '../config/blocks.ts';
import type { Material } from '../config/blocks.ts';
import { DUG, fittingOf, isBlock, isThing, materialOf, shapeOf, turnOf } from '../engine/cell.ts';
import type { Stage } from '../engine/cell.ts';
import type { Rect } from '../engine/build/area.ts';
import { GROUND, spotOf } from '../engine/grid.ts';
import type { Box, Grid } from '../engine/grid.ts';
import { HOLD } from '../engine/stability.ts';
import type { MapCamera, Place } from './map-camera.ts';
import { paintMove, paintPlus } from './handle-marks.ts';
import type { Palette } from './palette.ts';
import { drawFromAbove } from './from-above.ts';
import { drawSymbol, hasSymbol } from './symbols.ts';

export interface RouteLine {
	cells: number[];
	/** `blind` is a part of the main route that the player does not see. */
	look: 'main' | 'blind' | 'other' | 'new' | 'back' | 'shortcut';
}

/** A place to fight from where the player does not stand now. */
export const OTHER_SPOT = '#fbf3e4';

export const ROUTE_COLORS: Record<RouteLine['look'], keyof Palette & string> = { main: 'route', blind: 'blindRoute', other: 'otherRoute', new: 'newRoute', back: 'landing', shortcut: 'close' };

/** All that can be on the plan. A screen gives only what it needs. */
export interface MapPicture {
	grid: Grid;
	layer: number;
	stage: Stage;
	materials: Material[];
	palette: Palette;
	holds?: Uint8Array | null;
	/** Colors every block by how well it holds. Without it, only the bad ones get a frame. */
	showsStability?: boolean;
	/** The cells of the open step with their order. All others are pale. */
	orders?: ReadonlyMap<number, number>;
	done?: ReadonlySet<number>;
	/** The corner that the build starts from: numbers run from there along two sides. */
	countFrom?: Box | null;
	routes?: RouteLine[];
	landings?: number[];
	player?: number | null;
	/** The other places to fight from. */
	otherSpots?: number[];
	/** The points of a path that the player draws, and the steps between them. */
	/** The bends of the ramp or the wall in the hand, and where the next piece starts. */
	line?: { bends: Place[]; chosen: number; plus: Place | null; isAdding: boolean } | null;
	/** Where the zombie is on its walk. */
	walkAt?: { cells: number[]; at: number } | null;
	/** Cells with a thick colored frame. */
	frames?: { index: number; color: string }[];
	area?: Rect | null;
	/** A part that is not put down yet: its cells, and the box around it. */
	ghost?: { cells: ReadonlyMap<number, number>; area?: Rect } | null;
	mirrorX?: boolean;
	mirrorY?: boolean;
	ranges?: { index: number; reach: number }[];
}

const PALE = 0.34;
const BELOW = 0.26;
const FONT = '"Saira Condensed", sans-serif';

export function paintMap(context: CanvasRenderingContext2D, camera: MapCamera, picture: MapPicture) {
	new Painter(context, camera, picture).paint();
}

class Painter {
	private readonly context: CanvasRenderingContext2D;
	private readonly camera: MapCamera;
	private readonly picture: MapPicture;

	constructor(context: CanvasRenderingContext2D, camera: MapCamera, picture: MapPicture) {
		this.context = context;
		this.camera = camera;
		this.picture = picture;
	}

	paint() {
		const { context, camera } = this;
		context.clearRect(0, 0, camera.width, camera.height);
		this.paintPlot();
		this.forEachCell((index, x, y) => this.paintCell(index, x, y));
		this.paintLines();
		this.paintGhost();
		this.paintMirror();
		this.paintFrames();
		this.paintRanges();
		this.paintRoutes();
		this.paintLine();
		this.paintPlayers();
		this.paintWalker();
		if (this.picture.area) this.paintArea(this.picture.area);
		this.paintCounts();
	}

	/** Visits only the cells that are on the canvas. */
	private forEachCell(visit: (index: number, x: number, y: number) => void) {
		const { size } = this.picture.grid;
		const { camera } = this;
		const start = this.picture.layer * size * size;
		for (let position = 0; position < size * size; position++) {
			const { x, y } = camera.toCanvas(position % size, Math.floor(position / size));
			if (x > camera.width || y > camera.height || x + camera.cell < 0 || y + camera.cell < 0) continue;
			visit(start + position, x, y);
		}
	}

	private paintPlot() {
		const { context } = this;
		const { grid, palette, layer } = this.picture;
		const { x, y, width } = this.plotSquare(grid.size);
		context.fillStyle = layer < GROUND ? palette.earth : palette.paper;
		context.fillRect(x, y, width, width);
		context.lineWidth = 2;
		context.strokeStyle = palette.ink;
		context.strokeRect(x - 1, y - 1, width + 2, width + 2);
	}

	private plotSquare(size: number) {
		const { camera } = this;
		const a = camera.toCanvas(0, 0);
		const b = camera.toCanvas(size - 1, size - 1);
		return { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), width: size * camera.cell };
	}

	private paintCell(index: number, x: number, y: number) {
		const { grid, palette, layer, orders } = this.picture;
		const cell = grid.cells[index];
		const { size } = grid;
		if (layer < GROUND && (cell === DUG || (isThing(cell) && !isBlock(cell)))) this.fill(x, y, palette.hole);
		const below = layer > 0 ? grid.cells[index - size * size] : 0;
		if (isBlock(below) && !isBlock(cell)) {
			this.context.globalAlpha = BELOW;
			this.fill(x, y, this.colorOf(below));
			this.context.globalAlpha = 1;
		}
		const order = orders?.get(index);
		if (isThing(cell)) {
			this.context.globalAlpha = orders && order === undefined ? PALE : 1;
			this.paintThing(index, cell, x, y);
			this.context.globalAlpha = 1;
		} else if (order !== undefined) {
			this.fill(x, y, palette.hole);
		}
		if (order !== undefined) this.paintOrder(index, order, x, y);
	}

	private paintThing(index: number, cell: number, x: number, y: number) {
		const { palette, holds, showsStability } = this.picture;
		const hold = holds?.[index] ?? HOLD.none;
		const color = showsStability && isBlock(cell) && hold ? this.holdColor(hold) : this.colorOf(cell);
		if (isBlock(cell) && !hasSymbol(cell)) this.paintForm(cell, x, y, color);
		else {
			if (isBlock(cell) && shapeOf(cell) === PLATE) this.paintPlate(cell, x, y, color);
			else {
				this.fill(x, y, color, 0.5);
				this.outline(x, y);
			}
			drawSymbol(this.context, cell, x, y, this.camera.cell, this.camera.turn);
		}
		if (!showsStability && hold >= HOLD.close) this.frame(x, y, hold === HOLD.falls ? palette.falls : palette.close);
	}

	private paintForm(cell: number, x: number, y: number, color: string) {
		const { context } = this;
		const { cell: size, turn } = this.camera;
		context.save();
		context.translate(x + size / 2, y + size / 2);
		context.rotate((turn * Math.PI) / 2);
		context.translate(-size / 2, -size / 2);
		drawFromAbove(context, cell, size, color);
		context.restore();
	}

	/** A thin bar at the side that the plate stands against, so a pillar with plates still looks slim. */
	private paintPlate(cell: number, x: number, y: number, color: string) {
		const { cell: size, turn } = this.camera;
		const depth = Math.max(2.5, size * 0.3);
		const side = (turnOf(cell) + turn) % 4;
		const [left, top, width, height] = [
			[x, y, size, depth],
			[x + size - depth, y, depth, size],
			[x, y + size - depth, size, depth],
			[x, y, depth, size],
		][side];
		this.context.fillStyle = color;
		this.context.fillRect(left, top, width, height);
		if (size < 6) return;
		this.context.strokeStyle = '#1c211b';
		this.context.lineWidth = size < 14 ? 1 : 1.5;
		this.context.strokeRect(left + 0.5, top + 0.5, width - 1, height - 1);
	}

	private paintOrder(index: number, order: number, x: number, y: number) {
		const { cell } = this.camera;
		const { palette, done } = this.picture;
		if (done?.has(index)) {
			this.fill(x, y, palette.safe, 0.5);
			this.context.strokeStyle = '#ffffff';
			this.context.lineWidth = Math.max(2, cell * 0.12);
			this.context.beginPath();
			this.context.moveTo(x + cell * 0.24, y + cell * 0.52);
			this.context.lineTo(x + cell * 0.43, y + cell * 0.7);
			this.context.lineTo(x + cell * 0.77, y + cell * 0.3);
			this.context.stroke();
		} else if (order > 0 && cell >= 11) {
			this.write(String(order), x + cell / 2, y + cell / 2, Math.max(11, cell * 0.58), '#1c211b');
		}
	}

	private colorOf(cell: number): string {
		return isBlock(cell) ? this.picture.materials[materialOf(cell, this.picture.stage)].color : FITTINGS[fittingOf(cell)].color;
	}

	private holdColor(hold: number): string {
		const { palette } = this.picture;
		return ['', palette.held, palette.safe, palette.close, palette.falls][hold];
	}

	private fill(x: number, y: number, color: string, gap = 0) {
		this.context.fillStyle = color;
		this.context.fillRect(x + gap, y + gap, this.camera.cell - gap * 2, this.camera.cell - gap * 2);
	}

	/** Keeps light blocks clear on a light plan. */
	private outline(x: number, y: number) {
		if (this.camera.cell < 6) return;
		this.context.strokeStyle = '#1c211b';
		this.context.lineWidth = this.camera.cell < 14 ? 1 : 1.5;
		this.context.strokeRect(x + 0.5, y + 0.5, this.camera.cell - 1, this.camera.cell - 1);
	}

	private frame(x: number, y: number, color: string) {
		const width = Math.max(2, this.camera.cell * 0.13);
		this.context.strokeStyle = color;
		this.context.lineWidth = width;
		this.context.strokeRect(x + width / 2, y + width / 2, this.camera.cell - width, this.camera.cell - width);
	}

	private write(text: string, x: number, y: number, size: number, color: string) {
		const { context } = this;
		context.font = `700 ${size}px ${FONT}`;
		context.textAlign = 'center';
		context.textBaseline = 'middle';
		context.fillStyle = color;
		context.fillText(text, x, y + size * 0.05);
	}

	private writeCount(count: number, x: number, y: number, size: number) {
		const { palette } = this.picture;
		this.context.fillStyle = palette.paper;
		this.context.fillRect(x - size * 0.65, y - size * 0.6, size * 1.3, size * 1.2);
		this.write(String(count), x, y, size, palette.ink);
	}

	private paintLines() {
		const { context, camera } = this;
		const { grid, palette } = this.picture;
		if (camera.cell < 5) return;
		const { x, y, width } = this.plotSquare(grid.size);
		context.strokeStyle = palette.line;
		context.lineWidth = 1;
		context.beginPath();
		for (let at = 1; at < grid.size; at++) {
			const shift = Math.round(at * camera.cell) + 0.5;
			context.moveTo(x + shift, y);
			context.lineTo(x + shift, y + width);
			context.moveTo(x, y + shift);
			context.lineTo(x + width, y + shift);
		}
		context.globalAlpha = 0.7;
		context.stroke();
		context.globalAlpha = 1;
	}

	private rectOnCanvas(rect: Rect) {
		const a = this.camera.toCanvas(rect.x0, rect.y0);
		const b = this.camera.toCanvas(rect.x1, rect.y1);
		return { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), width: Math.abs(a.x - b.x) + this.camera.cell, height: Math.abs(a.y - b.y) + this.camera.cell };
	}

	private paintArea(rect: Rect) {
		const { x, y, width, height } = this.rectOnCanvas(rect);
		const { context } = this;
		context.strokeStyle = this.picture.palette.select;
		context.lineWidth = 3;
		context.strokeRect(x, y, width, height);
		context.globalAlpha = 0.16;
		context.fillStyle = this.picture.palette.select;
		context.fillRect(x, y, width, height);
		context.globalAlpha = 1;
		const size = `${rect.x1 - rect.x0 + 1} × ${rect.y1 - rect.y0 + 1}`;
		const labelY = y > 26 ? y - 14 : y + height + 14;
		context.font = `700 16px ${FONT}`;
		const labelWidth = context.measureText(size).width + 14;
		context.fillStyle = this.picture.palette.select;
		context.fillRect(x + width / 2 - labelWidth / 2, labelY - 11, labelWidth, 22);
		this.write(size, x + width / 2, labelY, 16, '#ffffff');
	}

	private paintGhost() {
		const { ghost, grid, layer } = this.picture;
		if (!ghost) return;
		const { size } = grid;
		const start = layer * size * size;
		for (const [index, cell] of ghost.cells) {
			if (index < start || index >= start + size * size || !isThing(cell)) continue;
			const { x, y } = spotOf(size, index);
			const at = this.camera.toCanvas(x, y);
			this.context.globalAlpha = 0.85;
			this.paintThing(-1, cell, at.x, at.y);
			this.context.globalAlpha = 1;
		}
		if (ghost.area) this.paintArea(ghost.area);
	}

	private paintMirror() {
		const { mirrorX, mirrorY, grid, palette } = this.picture;
		if (!mirrorX && !mirrorY) return;
		const { context } = this;
		const { x, y, width } = this.plotSquare(grid.size);
		context.strokeStyle = palette.select;
		context.lineWidth = 2;
		context.setLineDash([7, 6]);
		context.beginPath();
		if (mirrorX) {
			context.moveTo(x + width / 2, y);
			context.lineTo(x + width / 2, y + width);
		}
		if (mirrorY) {
			context.moveTo(x, y + width / 2);
			context.lineTo(x + width, y + width / 2);
		}
		context.stroke();
		context.setLineDash([]);
	}

	private paintFrames() {
		const { frames, grid, layer } = this.picture;
		for (const { index, color } of frames ?? []) {
			const spot = spotOf(grid.size, index);
			if (spot.z !== layer) continue;
			const { x, y } = this.camera.toCanvas(spot.x, spot.y);
			this.frame(x, y, color);
		}
	}

	private paintRanges() {
		const { ranges, grid, palette } = this.picture;
		for (const { index, reach } of ranges ?? []) {
			const center = this.centerOf(index, grid.size);
			this.context.strokeStyle = palette.select;
			this.context.lineWidth = 1.5;
			this.context.setLineDash([4, 5]);
			this.context.beginPath();
			this.context.arc(center.x, center.y, reach * this.camera.cell, 0, Math.PI * 2);
			this.context.stroke();
			this.context.setLineDash([]);
		}
	}

	private centerOf(index: number, size: number) {
		const spot = spotOf(size, index);
		const corner = this.camera.toCanvas(spot.x, spot.y);
		return { x: corner.x + this.camera.cell / 2, y: corner.y + this.camera.cell / 2, z: spot.z };
	}

	private paintRoutes() {
		const { routes, landings, grid, palette } = this.picture;
		for (const index of landings ?? []) {
			const { x, y } = this.centerOf(index, grid.size);
			this.context.fillStyle = palette.landing;
			this.context.beginPath();
			this.context.arc(x, y, Math.max(2, this.camera.cell * 0.17), 0, Math.PI * 2);
			this.context.fill();
		}
		// The main route goes last, so it is on top.
		for (const route of [...(routes ?? [])].reverse()) this.paintRoute(route);
	}

	/** A dark line under a bright one reads on every material. Parts far above or below the open layer are pale. */
	private paintRoute({ cells, look }: RouteLine) {
		const { grid, layer, palette } = this.picture;
		const { context, camera } = this;
		const color = palette[ROUTE_COLORS[look]] as string;
		const isThick = look === 'main' || look === 'new' || look === 'blind';
		const width = Math.max(3, camera.cell * (isThick ? 0.3 : 0.2));
		const points = cells.map((index) => this.centerOf(index, grid.size));
		const strokeAll = (strokeColor: string, strokeWidth: number) => {
			context.strokeStyle = strokeColor;
			context.lineWidth = strokeWidth;
			for (let at = 1; at < points.length; at++) {
				context.globalAlpha = Math.abs(points[at].z - layer) <= 1 ? 1 : 0.42;
				context.beginPath();
				context.moveTo(points[at - 1].x, points[at - 1].y);
				context.lineTo(points[at].x, points[at].y);
				context.stroke();
			}
			context.globalAlpha = 1;
		};
		context.lineCap = 'round';
		if (isThick) strokeAll('#1c0d10', width + 3);
		if (!isThick) context.setLineDash([width * 1.6, width * 1.8]);
		strokeAll(color, width);
		context.setLineDash([]);
		context.lineCap = 'butt';
		if (isThick) this.paintArrows(points, color, width);
	}

	private paintArrows(points: { x: number; y: number }[], color: string, width: number) {
		const { context } = this;
		const size = width * 1.5;
		for (let at = 3; at < points.length; at += 5) {
			const [from, to] = [points[at - 1], points[at]];
			context.save();
			context.translate(to.x, to.y);
			context.rotate(Math.atan2(to.y - from.y, to.x - from.x));
			context.beginPath();
			context.moveTo(size, 0);
			context.lineTo(-size * 0.7, -size);
			context.lineTo(-size * 0.7, size);
			context.closePath();
			context.fillStyle = color;
			context.strokeStyle = '#1c0d10';
			context.lineWidth = 1.5;
			context.fill();
			context.stroke();
			context.restore();
		}
	}

	/** The line in the hand: white marks change it, and the green plus adds to it. */
	private paintLine() {
		const { line, palette } = this.picture;
		if (!line) return;
		const { context, camera } = this;
		const middleOf = ({ x, y }: Place) => {
			const corner = camera.toCanvas(x, y);
			return { x: corner.x + camera.cell / 2, y: corner.y + camera.cell / 2 };
		};
		const radius = Math.max(9, camera.cell * 0.42);
		if (line.plus) {
			const [from, to] = [middleOf(line.bends.at(-1)!), middleOf(line.plus)];
			context.beginPath();
			context.moveTo(from.x, from.y);
			context.lineTo(to.x, to.y);
			context.setLineDash([5, 4]);
			context.lineWidth = 2;
			context.strokeStyle = palette.ink;
			context.stroke();
			context.setLineDash([]);
			paintPlus(context, to.x, to.y, radius);
		}
		line.bends.forEach((bend, at) => {
			const { x, y } = middleOf(bend);
			paintMove(context, x, y, line.isAdding ? radius * 0.45 : radius, at === line.chosen && !line.isAdding ? palette.select : null);
		});
	}

	private paintPlayers() {
		const { player, otherSpots = [], palette } = this.picture;
		for (const spot of otherSpots) this.paintPerson(spot, OTHER_SPOT);
		if (player !== null && player !== undefined) this.paintPerson(player, palette.player);
	}

	private paintWalker() {
		const { walkAt, grid } = this.picture;
		if (!walkAt) return;
		const [from, to] = [Math.floor(walkAt.at), Math.ceil(walkAt.at)].map((at) => this.centerOf(walkAt.cells[at], grid.size));
		const part = walkAt.at % 1;
		this.paintFigure(from.x + (to.x - from.x) * part, from.y + (to.y - from.y) * part, '#8fae72');
	}

	private paintPerson(index: number, color: string) {
		const { grid, layer } = this.picture;
		const { x, y, z } = this.centerOf(index, grid.size);
		this.context.globalAlpha = z === layer ? 1 : 0.6;
		this.paintFigure(x, y, color);
		this.context.globalAlpha = 1;
	}

	private paintFigure(x: number, y: number, color: string) {
		const { context } = this;
		const radius = Math.max(6, this.camera.cell * 0.42);
		context.beginPath();
		context.arc(x, y, radius, 0, Math.PI * 2);
		context.fillStyle = color;
		context.strokeStyle = '#1c211b';
		context.lineWidth = Math.max(2, radius * 0.22);
		context.fill();
		context.stroke();
		context.beginPath();
		context.arc(x, y - radius * 0.22, radius * 0.24, 0, Math.PI * 2);
		context.moveTo(x - radius * 0.42, y + radius * 0.52);
		context.arc(x, y + radius * 0.52, radius * 0.42, Math.PI, 0);
		context.fillStyle = '#1c211b';
		context.fill();
	}

	/** Numbers from the start corner, to the right and forward, as the player counts them in the game. */
	private paintCounts() {
		const { countFrom, palette } = this.picture;
		if (!countFrom) return;
		const { x, y, width, height } = this.rectOnCanvas(countFrom);
		const { cell } = this.camera;
		const { context } = this;
		const size = Math.max(10, Math.min(16, cell * 0.6));
		const every = cell >= 15 ? 1 : 5;
		// When the edge of the base is not on the canvas, the numbers stay at the edge of the canvas.
		const rowY = Math.min(y + height + size * 0.9, this.camera.height - size * 0.8);
		const columnX = Math.max(x - size * 0.9, size);
		for (let count = 1; count <= Math.round(width / cell); count++) {
			if (count % every === 0 || count === 1) this.writeCount(count, x + (count - 0.5) * cell, rowY, size);
		}
		for (let count = 1; count <= Math.round(height / cell); count++) {
			if (count % every === 0 || count === 1) this.writeCount(count, columnX, y + height - (count - 0.5) * cell, size);
		}
		context.strokeStyle = palette.select;
		context.lineWidth = 4;
		context.beginPath();
		context.moveTo(x - 2, y + height - cell * 1.6);
		context.lineTo(x - 2, y + height + 2);
		context.lineTo(x + cell * 1.6, y + height + 2);
		context.stroke();
	}
}
