/**
 * What the boards show right now. A change plays in two parts: first the tiles travel
 * (or leave), then the new state takes over with its pops. A new action never waits:
 * it finishes the running one at once.
 */
import type { Board, Dir, Game, Slide, Step, Tile } from '../core/types.ts';

/** How a tile shows itself in this moment. Each one is a class in board.css. */
export type Mark = '' | 'spawn' | 'join' | 'go-x' | 'go-y' | 'land-x' | 'land-y' | 'freeze' | 'crack' | 'leave' | 'pop' | 'trade';

export interface ViewTile extends Tile {
	mark: Mark;
}

export interface ViewBoard extends Omit<Board, 'tiles'> {
	tiles: ViewTile[];
}

type Marks = Map<number, Mark>;

const SLIDE_MS = 105;
const LEAVE_MS = 260;
const PULL_MS = 170;
/** The same time is in board.css, at .trade. */
const TRADE_MS = 260;

const viewOf = (boards: Board[], marks: Marks = new Map()): ViewBoard[] =>
	boards.map((b) => ({ ...b, tiles: b.tiles.map((t) => ({ ...t, mark: marks.get(t.id) ?? '' })) }));

/** The same tiles, moved to new cells. */
const moved = (boards: Board[], slides: Slide[]): Board[] => {
	const spots = new Map(slides.map((s) => [s.id, s]));
	return boards.map((b) => ({ ...b, tiles: b.tiles.map((t) => ({ ...t, ...spots.get(t.id) })) }));
};

export class Stage {
	boards = $state.raw<ViewBoard[]>([]);
	/** Less motion: every change shows at once. */
	calm = false;
	private timer = 0;
	private finish: (() => void) | null = null;

	constructor(game: Game) {
		this.boards = viewOf(game.boards);
	}

	/** Shows a game with no motion. */
	show(game: Game) {
		this.settle();
		this.boards = viewOf(game.boards);
	}

	/** Ends the running change now. */
	settle() {
		clearTimeout(this.timer);
		const finish = this.finish;
		this.finish = null;
		finish?.();
	}

	private play(first: ViewBoard[], ms: number, after: Game, marks: Marks, then: () => void) {
		this.settle();
		this.finish = () => {
			this.boards = viewOf(after.boards, marks);
			then();
		};
		if (this.calm) return this.settle();
		this.boards = first;
		this.timer = window.setTimeout(() => this.settle(), ms);
	}

	slide(before: Game, after: Game, step: Step, dir: Dir, then: () => void) {
		const axis = dir === 'left' || dir === 'right' ? 'x' : 'y';
		const old = new Map(before.boards.flatMap((b) => b.tiles).map((t) => [t.id, t]));
		const travelers = step.slides.filter((s) => old.get(s.id)!.row !== s.row || old.get(s.id)!.col !== s.col);
		const going: Marks = new Map(travelers.map((s) => [s.id, `go-${axis}`]));
		const landing: Marks = new Map(travelers.map((s) => [s.id, `land-${axis}`]));
		for (const id of step.spawned) landing.set(id, 'spawn');
		for (const join of step.joins) landing.set(join.tile.id, 'join');
		for (const id of step.cracked) landing.set(id, 'crack');
		if (step.froze !== null) landing.set(step.froze, 'freeze');
		this.play(viewOf(moved(before.boards, step.slides), going), SLIDE_MS, after, landing, then);
	}

	/** A tile flies off (an order) or pops (a bubble). */
	leave(before: Game, after: Game, id: number, how: 'leave' | 'pop', then: () => void) {
		this.play(viewOf(before.boards, new Map([[id, how]])), LEAVE_MS, after, new Map(), then);
	}

	/** Two tiles change places. */
	trade(before: Game, after: Game, ids: [number, number], then: () => void) {
		this.play(viewOf(after.boards, new Map(ids.map((id) => [id, 'trade']))), TRADE_MS, after, new Map(), then);
	}

	/** Tiles run to one spot and become a new tile (the magnet, and the wild power). */
	pull(before: Game, after: Game, gone: number[], made: Tile, then: () => void) {
		const slides = gone.map((id) => ({ id, row: made.row, col: made.col }));
		this.play(viewOf(moved(before.boards, slides)), gone.length > 1 ? PULL_MS : 0, after, new Map([[made.id, 'join']]), then);
	}
}
