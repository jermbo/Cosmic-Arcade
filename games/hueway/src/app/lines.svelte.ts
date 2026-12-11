/**
 * Drawing lines on one board, with undo and sound. Used by the Endless modes.
 * Wrap the component that uses it in a `{#key}` of the puzzle id, so a new board starts clean.
 */
import type { Puzzle } from '../core/types.ts';
import { audio } from './audio.ts';
import type { Drag, Paths } from './game.ts';
import { dragTo, dragView, emptyPaths, isLinked, isSolved, progress, samePaths, startDrag } from './game.ts';

interface Options {
	initial?: Paths;
	haptics: boolean;
	/** After each change that sticks (for saving). */
	onChange?: (paths: Paths) => void;
	onSolved?: (paths: Paths) => void;
}

/** `o` is read each time it is needed, so it always has the latest options. */
export function createLines(p: Puzzle, o: () => Options) {
	const initial = o().initial;
	let paths = $state.raw<Paths>(initial && initial.length === p.pairs.length ? initial : emptyPaths(p));
	let drag = $state.raw<Drag | null>(null);
	let history = $state.raw<Paths[]>([]);
	let pulse = $state(-1);
	let solved = $state(false);
	let dragNow: Drag | null = null;
	// The app closed right after the last line went in: the board is already solved, so finish it now.
	if (isSolved(p, paths)) {
		solved = true;
		const done = paths;
		queueMicrotask(() => o().onSolved?.(done));
	}

	const view = $derived(drag ? dragView(drag) : paths);
	const linked = $derived(p.pairs.map((_, k) => isLinked(p, view, k)));
	const prog = $derived(progress(p, view));
	const buzz = (ms: number) => o().haptics && navigator.vibrate?.(ms);
	const flash = (k: number) => {
		pulse = k;
		window.setTimeout(() => (pulse = -1), 650);
	};

	function commit(next: Paths) {
		if (samePaths(paths, next)) return;
		history = [...history.slice(-60), paths];
		paths = next;
		o().onChange?.(next);
		if (isSolved(p, next)) {
			solved = true;
			buzz(30);
			o().onSolved?.(next);
		}
	}

	return {
		get view() {
			return view;
		},
		get linked() {
			return linked;
		},
		get pulse() {
			return pulse;
		},
		get solved() {
			return solved;
		},
		get drawing() {
			return drag ? drag.color : -1;
		},
		get progress() {
			return prog;
		},
		get canUndo() {
			return history.length > 0 && !solved;
		},
		down(cell: number) {
			if (solved) return;
			const d = startDrag(p, paths, cell);
			if (!d) return;
			dragNow = d;
			drag = d;
			audio.play('pick');
			buzz(6);
		},
		move(cell: number) {
			const d = dragNow;
			if (!d) return;
			const next = dragTo(p, d, cell);
			if (next.path === d.path) return;
			if (next.path.length > d.path.length) {
				audio.step(next.color, next.path.length);
				if (isLinked(p, dragView(next), next.color)) {
					audio.play('link');
					flash(next.color);
					buzz(14);
				}
			}
			dragNow = next;
			drag = next;
		},
		up() {
			const d = dragNow;
			if (!d) return;
			dragNow = null;
			drag = null;
			if (d.path.length === 1 && d.base[d.color].length > 1) audio.play('clear');
			commit(dragView(d));
		},
		undo() {
			if (!history.length || solved) return;
			const prev = history[history.length - 1];
			paths = prev;
			history = history.slice(0, -1);
			o().onChange?.(prev);
			audio.play('undo');
		},
		clear() {
			if (solved) return;
			commit(emptyPaths(p));
			audio.play('clear');
		},
	};
}

export type Lines = ReturnType<typeof createLines>;
