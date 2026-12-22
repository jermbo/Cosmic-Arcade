/** What goes off, in which order, and what it takes with it. */
import { ALL_CELLS, cellAt, cellsWithin, columnCells, columnOf, distance, inside, rowCells, rowOf } from './grid.ts';
import { BLAST_MS_PER_CELL } from './tuning.ts';
import type { Blast, Board, Stone, Gone, Special } from './types.ts';

/** Milliseconds between two targets of a moonstone. */
export const BEAM_GAP_MS = 45;
/** A moonstone gathers its light before the targets go. */
export const BEAM_CHARGE_MS = 260;

/** Collects the pieces one wave clears. Specials it reaches go off too. */
export class Wave {
	readonly gone = new Map<number, Gone>();
	readonly blasts: Blast[] = [];
	private readonly board: Board;
	/** Specials that are already spent, so they do not go off a second time. */
	private readonly spent = new Set<number>();

	constructor(board: Board) {
		this.board = [...board];
	}

	clear(cell: number, delay: number, into: number | null = null) {
		const piece = this.board[cell];
		if (!piece || this.gone.has(cell)) return;
		this.gone.set(cell, { piece, at: cell, delay, into });
		if (piece.special && !this.spent.has(cell)) this.setOff(cell, piece.special, delay);
	}

	private setOff(cell: number, special: Special, delay: number) {
		this.spent.add(cell);
		if (special === 'comet-row') this.sweepRow(cell, delay);
		else if (special === 'comet-column') this.sweepColumn(cell, delay);
		else if (special === 'supernova') this.burst(cell, 1, delay);
		else this.shine(cell, this.mostCommonStone(), delay);
	}

	private sweepRow(cell: number, delay: number) {
		this.blasts.push({ shape: 'row', at: cell, delay });
		this.reach(cell, rowCells(rowOf(cell)), delay);
	}

	private sweepColumn(cell: number, delay: number) {
		this.blasts.push({ shape: 'column', at: cell, delay });
		this.reach(cell, columnCells(columnOf(cell)), delay);
	}

	private burst(cell: number, radius: number, delay: number) {
		this.blasts.push({ shape: 'burst', at: cell, radius, delay });
		this.reach(cell, cellsWithin(cell, radius), delay);
	}

	/** Nearest cells first, so a chain of specials runs outward. */
	private reach(from: number, cells: number[], delay: number) {
		const byDistance = [...cells].sort((first, second) => distance(first, from) - distance(second, from));
		for (const cell of byDistance) this.clear(cell, delay + distance(cell, from) * BLAST_MS_PER_CELL);
	}

	private stoneCells = (stone: Stone) => ALL_CELLS.filter((cell) => this.board[cell]?.stone === stone && !this.gone.has(cell));

	private mostCommonStone(): Stone | null {
		const counts = new Map<Stone, number>();
		for (const cell of ALL_CELLS) {
			const stone = this.board[cell]?.stone;
			if (stone && !this.gone.has(cell)) counts.set(stone, (counts.get(stone) ?? 0) + 1);
		}
		return [...counts].sort((first, second) => second[1] - first[1])[0]?.[0] ?? null;
	}

	/** A moonstone clears one stone. With `turnInto`, each of them becomes that special first. */
	private shine(cell: number, stone: Stone | null, delay: number, turnInto: Special | null = null) {
		if (!stone) return;
		const targets = this.stoneCells(stone);
		this.blasts.push({ shape: 'beams', at: cell, targets, delay });
		if (turnInto) targets.forEach((target, index) => this.changeTo(target, turnInto, index));
		targets.forEach((target, index) => this.clear(target, delay + BEAM_CHARGE_MS + index * BEAM_GAP_MS));
	}

	private changeTo(cell: number, special: Special, index: number) {
		const piece = this.board[cell];
		if (!piece) return;
		const isComet = special === 'comet-row' || special === 'comet-column';
		const turned = isComet ? (index % 2 ? 'comet-row' : 'comet-column') : special;
		this.board[cell] = { ...piece, special: turned };
	}

	/** Two pieces swapped together that go off with no match. `cell` is where the finger ended. */
	combine(cell: number, other: number) {
		const first = this.board[cell]!;
		const second = this.board[other]!;
		this.spent.add(cell).add(other);
		this.clear(cell, 0);
		this.clear(other, 0, cell);
		if (first.special === 'moonstone' && second.special === 'moonstone') return this.burst(cell, 8, 0);
		if (first.special === 'moonstone') return this.shine(cell, second.stone, 0, second.special);
		if (second.special === 'moonstone') return this.shine(cell, first.stone, 0, first.special);
		if (first.special === 'supernova' && second.special === 'supernova') return this.burst(cell, 2, 0);
		if (first.special === 'supernova' || second.special === 'supernova') return this.wideCross(cell);
		this.sweepRow(cell, 0);
		this.sweepColumn(cell, 0);
	}

	/** A comet with a supernova: three rows and three columns. */
	private wideCross(cell: number) {
		for (const offset of [0, -1, 1]) {
			const row = rowOf(cell) + offset;
			const column = columnOf(cell) + offset;
			if (inside(row, 0)) this.sweepRow(cellAt(row, columnOf(cell)), 0);
			if (inside(0, column)) this.sweepColumn(cellAt(rowOf(cell), column), 0);
		}
	}
}
