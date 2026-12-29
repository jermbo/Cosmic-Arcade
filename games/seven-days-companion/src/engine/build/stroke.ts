// Turns a freehand drag into clean straight stretches. The hand may shake, and it may go back to take a piece away.
import { WAYS, bendsOf, landingOf, runOf, stepsOf, TOP_LEVEL, turnsOf, withLevels } from './lane.ts';
import type { Bend, Lane, Rise, Step } from './lane.ts';
import { GROUND } from '../grid.ts';

interface Cell {
	x: number;
	y: number;
}
type Axis = 'x' | 'y';
const otherOf = (axis: Axis): Axis => (axis === 'x' ? 'y' : 'x');

/** After so many cells to the side without going on, a bend is fixed. */
const SURE = 3;
/** Less than this to the side is a shaking hand. */
const SIDEWAYS = 2;

export class Stroke {
	/** The bends that are fixed, with the axis that the line leaves them along. */
	private readonly corners: { at: Cell; axis: Axis | null }[];
	private hand: Cell;
	/** Where the line turns now, along the axis. It can still move. */
	private turnAt = 0;
	private sideWhenTurned = 0;
	/** For each cell of the line: up, flat or down. */
	private modes: Rise[];
	private readonly startLevel: number;
	private readonly lane: Omit<Lane, 'points'>;

	constructor(start: Bend, lane: Omit<Lane, 'points'>, mode: Rise) {
		this.corners = [{ at: { x: start.x, y: start.y }, axis: null }];
		this.hand = { x: start.x, y: start.y };
		this.modes = [mode];
		this.startLevel = start.z;
		this.lane = { ...lane, endsFlat: false };
	}

	/** Goes on from the end of a line. */
	static from(lane: Lane): Stroke {
		const stroke = new Stroke(lane.points[0], lane, 0);
		const turns = turnsOf(lane);
		const axisOf = (turn: number): Axis => (turn % 2 ? 'x' : 'y');
		stroke.corners[0].axis = turns.length && lane.points.some((point) => point.x !== lane.points[0].x || point.y !== lane.points[0].y) ? axisOf(turns[0]) : null;
		turns.forEach((turn, at) => {
			if (at && turn !== turns[at - 1]) stroke.corners.push({ at: { x: lane.points[at].x, y: lane.points[at].y }, axis: axisOf(turn) });
		});
		const end = lane.points.at(-1)!;
		stroke.hand = { x: end.x, y: end.y };
		const { at, axis } = stroke.corners.at(-1)!;
		stroke.turnAt = axis ? end[axis] - at[axis] : 0;
		stroke.modes = stepsOf(lane).map(({ by }) => by);
		return stroke;
	}

	moveTo(cell: Cell, mode: Rise) {
		const [dx, dy] = [cell.x - this.hand.x, cell.y - this.hand.y];
		const far = Math.max(Math.abs(dx), Math.abs(dy));
		const from = this.hand;
		// A fast hand skips cells.
		for (let at = 1; at <= far; at++) this.stepTo({ x: from.x + Math.round((dx * at) / far), y: from.y + Math.round((dy * at) / far) });
		const { length } = this.line();
		if (this.modes.length > length) this.modes.length = length;
		while (this.modes.length < length) this.modes.push(mode);
		// The first cell gets the way of the first move.
		if (length > 1 && this.corners.length === 1 && this.modes.length === length && this.modes.slice(1).every((one) => one === mode)) this.modes[0] = mode;
	}

	private stepTo(cell: Cell) {
		this.hand = cell;
		const corner = this.corners.at(-1)!;
		const [across, along] = [Math.abs(cell.x - corner.at.x), Math.abs(cell.y - corner.at.y)];
		if (!corner.axis) {
			if (!across && !along) return;
			corner.axis = across >= along ? 'x' : 'y';
			this.turnAt = 0;
			this.sideWhenTurned = 0;
		}
		const side = otherOf(corner.axis);
		const forward = cell[corner.axis] - corner.at[corner.axis];
		const aside = cell[side] - corner.at[side];
		if (this.corners.length === 1 && Math.abs(forward) <= 1 && Math.abs(aside) >= SURE) {
			corner.axis = side;
			this.turnAt = aside;
			this.sideWhenTurned = forward;
			return;
		}
		// The hand came all the way back to the bend, so the bend goes away.
		if (forward === 0 && this.corners.length > 1 && Math.abs(aside) < SIDEWAYS) {
			this.corners.pop();
			const before = this.corners.at(-1)!;
			this.turnAt = cell[before.axis!] - before.at[before.axis!];
			this.sideWhenTurned = 0;
			return;
		}
		const isAside = Math.abs(aside) >= SIDEWAYS;
		const isBack = isAside && Math.sign(this.turnAt) * (this.turnAt - forward) >= SIDEWAYS;
		const isSure = isAside && Math.abs(aside - this.sideWhenTurned) >= SURE && Math.abs(forward - this.turnAt) <= 1;
		if ((isBack || isSure) && this.turnAt) {
			const bend = { ...corner.at, [corner.axis]: corner.at[corner.axis] + this.turnAt };
			this.corners.push({ at: bend, axis: side });
			this.turnAt = cell[side] - bend[side];
			this.sideWhenTurned = 0;
			return;
		}
		if (!isAside || Math.abs(forward) > Math.abs(this.turnAt) || !this.turnAt) {
			if (forward !== this.turnAt) this.sideWhenTurned = aside;
			this.turnAt = forward;
		}
	}

	/** Every cell from the start to the hand. */
	private line(): (Cell & { turn: number })[] {
		const stops = this.corners.map(({ at }) => at);
		const { at, axis } = this.corners.at(-1)!;
		if (axis) {
			const side = otherOf(axis);
			const bend = { ...at, [axis]: at[axis] + this.turnAt };
			stops.push(bend);
			if (Math.abs(this.hand[side] - at[side]) >= Math.max(SIDEWAYS, this.lane.width)) stops.push({ ...bend, [side]: this.hand[side] });
		}
		const cells: (Cell & { turn: number })[] = [{ ...stops[0], turn: this.lane.turn }];
		stops.slice(1).forEach((stop, index) => {
			const from = stops[index];
			const length = Math.abs(stop.x - from.x) + Math.abs(stop.y - from.y);
			if (!length) return;
			const turn = stop.x !== from.x ? (stop.x > from.x ? 1 : 3) : stop.y > from.y ? 2 : 0;
			const [dx, dy] = WAYS[turn];
			if (cells.length === 1) cells[0].turn = turn;
			for (let step = 1; step <= length; step++) cells.push({ x: from.x + dx * step, y: from.y + dy * step, turn });
		});
		return cells;
	}

	/** The line with its heights. */
	steps(): Step[] {
		const { style, width } = this.lane;
		const run = runOf(style);
		const cells = this.line();
		const isFlat = new Set<number>();
		cells.forEach(({ turn }, at) => {
			const next = cells[at + 1];
			if (!next || next.turn === turn) return;
			for (let near = at - landingOf(width, turn).before; near <= at + landingOf(width, next.turn).after; near++) isFlat.add(near);
		});
		const rises: Rise[] = cells.map(() => 0);
		let level = this.startLevel;
		for (let at = 0; at < cells.length; at++) {
			const by = this.modes[at] ?? 0;
			const wanted = Array.from({ length: run }, (_, more) => at + more);
			const fits = wanted.every((other) => other < cells.length && !isFlat.has(other) && cells[other].turn === cells[at].turn && (this.modes[other] ?? 0) === by);
			if (!by || !fits || level + by > TOP_LEVEL || level + by < GROUND) continue;
			for (const other of wanted) rises[other] = by;
			level += by;
			at += run - 1;
		}
		return withLevels(cells.map((cell, at) => ({ ...cell, by: rises[at], z: 0, half: 0 })), this.startLevel, style);
	}

	bends(): Bend[] {
		return bendsOf(this.steps(), this.lane.style);
	}
}

/** Goes on from the end of a line that is there. A turn after a climb gets a landing of its own, so the climb keeps its height. */
export class NextStroke {
	private readonly direct: Stroke;
	private readonly withLanding: Stroke | null = null;
	private readonly before: Step[];
	private readonly end: Bend;
	private readonly way: [number, number];
	private readonly length: number;

	constructor(size: number, lane: Lane) {
		this.direct = Stroke.from(lane);
		this.before = stepsOf(lane);
		const last = this.before.at(-1)!;
		this.end = lane.points.at(-1)!;
		this.way = WAYS[last.turn];
		this.length = landingOf(lane.width, last.turn).before + 1;
		if (!last.by) return;
		const landing = this.besideLanding(this.end);
		const isInPlot = landing.x >= 0 && landing.y >= 0 && landing.x < size && landing.y < size;
		if (isInPlot) this.withLanding = Stroke.from({ ...lane, points: [...lane.points, landing] });
	}

	/** A hand next to the old end means next to the landing. */
	private besideLanding<Kind extends Cell>(cell: Kind): Kind {
		const [dx, dy] = this.way;
		const forward = (cell.x - this.end.x) * dx + (cell.y - this.end.y) * dy;
		const more = Math.abs(forward) < this.length + 1 ? this.length - forward : 0;
		return { ...cell, x: cell.x + dx * more, y: cell.y + dy * more };
	}

	moveTo(cell: Cell, mode: Rise) {
		this.direct.moveTo(cell, mode);
		this.withLanding?.moveTo(this.besideLanding(cell), mode);
	}

	bends(): Bend[] {
		const steps = this.direct.steps();
		const hasLostHeight = steps.length > this.before.length && this.before.some(({ by }, at) => by !== steps[at].by);
		return (hasLostHeight && this.withLanding ? this.withLanding : this.direct).bends();
	}
}
