// The base from one side, as on a blueprint. A cut takes the front off and shows what is inside.
import { FITTINGS } from '../config/blocks.ts';
import type { Material } from '../config/blocks.ts';
import { fittingOf, isBlock, isThing, materialOf, shapeOf } from '../engine/cell.ts';
import type { Stage } from '../engine/cell.ts';
import { boundsOf, GROUND, indexOf, isEarth, layerName, layerNumber } from '../engine/grid.ts';
import type { Box, Grid } from '../engine/grid.ts';
import { dot, formOf } from '../engine/orient.ts';
import type { Side } from '../engine/orient.ts';
import type { Point } from '../engine/solids.ts';
import { INK, mixed, tracePolygon } from './ink.ts';
import type { Palette } from './palette.ts';

export interface SidePicture {
	grid: Grid;
	stage: Stage;
	materials: Material[];
	palette: Palette;
	/** Where the player looks from: 0 front, 1 right, 2 back, 3 left. */
	from: number;
	/** How many blocks of the base are cut off in front. */
	cut: number;
	/** The open layer. It gets a band. */
	layer: number | null;
	/** The cells of the open step. They get a frame. */
	marked: ReadonlySet<number>;
}

export const SIDE_NAMES = ['Front', 'Right', 'Back', 'Left'];

/** For each side: to the eye, and to the right of the player who looks at it. */
const LOOKS: { toEye: Point; right: Point }[] = [
	{ toEye: [0, 1, 0], right: [1, 0, 0] },
	{ toEye: [1, 0, 0], right: [0, -1, 0] },
	{ toEye: [0, -1, 0], right: [-1, 0, 0] },
	{ toEye: [-1, 0, 0], right: [0, 1, 0] },
];

const ROOM_LEFT = 38;
const ROOM_RIGHT = 14;
const ROOM_TOP = 16;
const ROOM_BOTTOM = 34;
const LARGEST_CELL = 44;
/** Free blocks around the base. */
const AROUND = 1;
/** Each block further away gets closer to the color of the paper, up to a limit. */
const FADE_PER_BLOCK = 0.055;
const MOST_FADE = 0.62;
const FONT = '"Saira Condensed", sans-serif';

/** How many blocks deep the base is from this side. A cut can take all but the last one. */
export function depthFrom(grid: Grid, from: number): number {
	const bounds = boundsOf(grid);
	if (!bounds) return 1;
	return from % 2 ? bounds.x1 - bounds.x0 + 1 : bounds.y1 - bounds.y0 + 1;
}

export function paintSide(context: CanvasRenderingContext2D, width: number, height: number, picture: SidePicture) {
	context.clearRect(0, 0, width, height);
	const bounds = boundsOf(picture.grid);
	if (bounds) new SidePainter(context, width, height, picture, bounds).paint();
}

class SidePainter {
	private readonly context: CanvasRenderingContext2D;
	private readonly picture: SidePicture;
	private readonly bounds: Box;
	private readonly cell: number;
	private readonly left: number;
	private readonly bottom: number;
	/** How many columns the base has from this side, and how deep it is. */
	private readonly columns: number;
	private readonly depth: number;
	private readonly low: number;
	private readonly high: number;

	constructor(context: CanvasRenderingContext2D, width: number, height: number, picture: SidePicture, bounds: Box) {
		this.context = context;
		this.picture = picture;
		this.bounds = bounds;
		const [wide, deep] = [bounds.x1 - bounds.x0 + 1, bounds.y1 - bounds.y0 + 1];
		[this.columns, this.depth] = picture.from % 2 ? [deep, wide] : [wide, deep];
		this.low = Math.min(bounds.z0, GROUND - 1);
		this.high = bounds.z1;
		const [across, up] = [this.columns + AROUND * 2, this.high - this.low + 1];
		const [roomX, roomY] = [width - ROOM_LEFT - ROOM_RIGHT, height - ROOM_TOP - ROOM_BOTTOM];
		this.cell = Math.max(2, Math.min(LARGEST_CELL, roomX / across, roomY / up));
		this.left = ROOM_LEFT + (roomX - this.columns * this.cell) / 2;
		this.bottom = ROOM_TOP + (roomY + up * this.cell) / 2;
	}

	paint() {
		this.paintPaper();
		for (let z = this.low; z <= this.high; z++) for (let column = 0; column < this.columns; column++) this.paintColumn(column, z);
		this.paintGround();
		this.paintNumbers();
	}

	private xOf = (column: number): number => this.left + column * this.cell;
	/** The top of a layer. */
	private topOf = (z: number): number => this.bottom - (z - this.low + 1) * this.cell;

	/** The cell at a column, a layer, and so many blocks behind the front of the base. */
	private indexAt(column: number, z: number, behind: number): number {
		const { x0, y0, x1, y1 } = this.bounds;
		const [x, y] = [
			[x0 + column, y1 - behind],
			[x1 - behind, y1 - column],
			[x1 - column, y0 + behind],
			[x0 + behind, y0 + column],
		][this.picture.from];
		return indexOf(this.picture.grid.size, x, y, z);
	}

	private paintPaper() {
		const { context } = this;
		const { palette, layer } = this.picture;
		const [start, end] = [this.xOf(-AROUND), this.xOf(this.columns + AROUND)];
		if (layer !== null) {
			context.fillStyle = palette.select;
			context.globalAlpha = 0.2;
			context.fillRect(start, this.topOf(layer), end - start, this.cell);
			context.globalAlpha = 1;
		}
		if (this.cell < 5) return;
		context.strokeStyle = palette.line;
		context.lineWidth = 1;
		context.beginPath();
		for (let z = this.low; z <= this.high + 1; z++) {
			context.moveTo(start, this.topOf(z - 1));
			context.lineTo(end, this.topOf(z - 1));
		}
		for (let column = -AROUND; column <= this.columns + AROUND; column++) {
			context.moveTo(this.xOf(column), this.topOf(this.high));
			context.lineTo(this.xOf(column), this.bottom);
		}
		context.globalAlpha = 0.6;
		context.stroke();
		context.globalAlpha = 1;
	}

	/** Everything in a line away from the eye, up to the first thing that hides the rest. The furthest goes first. */
	private paintColumn(column: number, z: number) {
		const { grid, cut } = this.picture;
		const seen: number[] = [];
		for (let behind = cut; behind < this.depth; behind++) {
			const index = this.indexAt(column, z, behind);
			if (isEarth(grid, index)) {
				seen.push(behind);
				break;
			}
			const cell = grid.cells[index];
			if (!isThing(cell)) continue;
			seen.push(behind);
			if (isBlock(cell) && shapeOf(cell) === 0) break;
		}
		for (const behind of seen.reverse()) this.paintCell(this.indexAt(column, z, behind), column, z, Math.min(MOST_FADE, (behind - cut) * FADE_PER_BLOCK));
	}

	private paintCell(index: number, column: number, z: number, fade: number) {
		const { grid, palette, materials, stage, marked } = this.picture;
		const { context } = this;
		const cell = grid.cells[index];
		const [x, y] = [this.xOf(column), this.topOf(z)];
		if (isEarth(grid, index)) {
			context.fillStyle = mixed(palette.earth, palette.paper, fade);
			context.fillRect(x, y, this.cell + 0.5, this.cell + 0.5);
			return;
		}
		const color = mixed(isBlock(cell) ? materials[materialOf(cell, stage)].color : FITTINGS[fittingOf(cell)].color, palette.paper, fade);
		for (const side of this.sidesToEye(cell)) this.paintFace(side, x, y, color);
		if (marked.has(index)) {
			const line = Math.max(2, this.cell * 0.14);
			context.strokeStyle = palette.select;
			context.lineWidth = line;
			context.strokeRect(x + line / 2, y + line / 2, this.cell - line, this.cell - line);
		}
	}

	/** The faces that the player sees, the furthest first. */
	private sidesToEye(cell: number): Side[] {
		const { toEye } = LOOKS[this.picture.from];
		const distanceOf = ({ points }: Side) => points.reduce((sum, point) => sum + dot(point, toEye), 0) / points.length;
		return formOf(cell).solids.flatMap(({ sides }) => sides.filter(({ normal }) => dot(normal, toEye) > 0.01)).sort((a, b) => distanceOf(a) - distanceOf(b));
	}

	private paintFace({ points, normal, isPlain }: Side, x: number, y: number, color: string) {
		const { context } = this;
		const { toEye, right } = LOOKS[this.picture.from];
		tracePolygon(context, points.map((point) => [x + (dot([point[0] - 0.5, point[1] - 0.5, 0], right) + 0.5) * this.cell, y + (1 - point[2]) * this.cell] as const));
		// A slope turns a little away from the eye, so it is darker than a wall.
		context.fillStyle = mixed(color, INK, (1 - dot(normal, toEye)) * 0.5);
		context.fill();
		if (this.cell < 5 || isPlain) return;
		context.strokeStyle = INK;
		context.lineWidth = this.cell < 14 ? 0.75 : 1.25;
		context.stroke();
	}

	private paintGround() {
		const { context } = this;
		const y = this.topOf(GROUND - 1);
		context.strokeStyle = this.picture.palette.ink;
		context.lineWidth = 3;
		context.beginPath();
		context.moveTo(this.xOf(-AROUND), y);
		context.lineTo(this.xOf(this.columns + AROUND), y);
		context.stroke();
	}

	/** The levels on the left, and the width of the base below it. */
	private paintNumbers() {
		const { context } = this;
		const { palette, layer } = this.picture;
		const size = Math.max(11, Math.min(16, this.cell * 0.75));
		const every = this.cell >= 13 ? 1 : this.cell >= 6 ? 2 : 5;
		context.textBaseline = 'middle';
		context.textAlign = 'right';
		for (let z = this.low; z <= this.high; z++) {
			const isOpen = z === layer;
			if (!isOpen && layerNumber(z) % every) continue;
			context.font = `${isOpen ? 700 : 600} ${isOpen ? size + 2 : size}px ${FONT}`;
			context.fillStyle = isOpen ? palette.select : palette.ink;
			context.fillText(layerName(z), this.xOf(-AROUND) - 6, this.topOf(z) + this.cell / 2 + 1);
		}
		const y = this.bottom + 13;
		context.strokeStyle = palette.ink;
		context.lineWidth = 1.5;
		context.beginPath();
		for (const x of [this.xOf(0), this.xOf(this.columns)]) {
			context.moveTo(x, y - 5);
			context.lineTo(x, y + 5);
		}
		context.moveTo(this.xOf(0), y);
		context.lineTo(this.xOf(this.columns), y);
		context.stroke();
		const text = `${this.columns} wide`;
		context.font = `700 15px ${FONT}`;
		context.textAlign = 'center';
		const half = context.measureText(text).width / 2 + 6;
		context.fillStyle = palette.paper;
		context.fillRect(this.xOf(this.columns / 2) - half, y - 9, half * 2, 18);
		context.fillStyle = palette.ink;
		context.fillText(text, this.xOf(this.columns / 2), y + 1);
	}
}
