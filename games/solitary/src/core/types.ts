import type { Slot } from './cards.ts';

export type ModeId = 'klondike' | 'spider' | 'freecell';
export type PileKind = 'stock' | 'waste' | 'foundation' | 'tableau' | 'cell';
/** The hidden Klondike cheats. Their limits are data in `rules/cheats.ts`. */
export type CheatId = 'tuck' | 'wild' | 'reshuffle';

export interface DealOptions {
	draw: 1 | 3; // Klondike
	suits: 1 | 2 | 4; // Spider
}

/** The whole board. Small and plain, so undo can keep full copies. */
export interface State {
	piles: Record<string, Slot[]>;
	/** Cards the player took down from a foundation. Auto-move leaves them alone. */
	noAuto: number[];
	redeals: number;
	/** Klondike: the wild card, until it reaches a foundation. */
	wild?: number | null;
	/** Klondike: how many times each cheat was used this game. */
	used?: Partial<Record<CheatId, number>>;
}

export interface Move {
	from: string;
	index: number; // first card of the run in the source pile
	to: string;
}

export type Hint =
	| { kind: 'move'; move: Move; score: number }
	| { kind: 'stock'; score: number; text: string };

export function cloneState(state: State): State {
	const piles: Record<string, Slot[]> = {};
	for (const key in state.piles) piles[key] = state.piles[key].map((c) => ({ id: c.id, up: c.up }));
	const next: State = { piles, noAuto: state.noAuto.slice(), redeals: state.redeals };
	if (state.wild !== undefined) next.wild = state.wild;
	if (state.used) next.used = { ...state.used };
	return next;
}

/** A short key for a mode and its options: for bests and stats. */
export function variantKey(mode: ModeId, opts: DealOptions): string {
	if (mode === 'klondike') return `klondike-${opts.draw}`;
	if (mode === 'spider') return `spider-${opts.suits}`;
	return 'freecell';
}
