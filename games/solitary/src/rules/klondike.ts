import { isRed, makeDeck, type CardDef } from '../core/cards.ts';
import { shuffle } from '../core/rng.ts';
import { cloneState, type CheatId, type DealOptions, type Hint, type Move, type State } from '../core/types.ts';
import { Rules, type StockResult } from './base.ts';

export const TABLEAU = ['t0', 't1', 't2', 't3', 't4', 't5', 't6'];
export const FOUNDATIONS = ['f0', 'f1', 'f2', 'f3'];

export class Klondike extends Rules {
	readonly mode = 'klondike' as const;
	readonly pileIds = ['stock', 'waste', ...FOUNDATIONS, ...TABLEAU];
	override readonly hasCheats: boolean = true;

	constructor(opts: DealOptions, seed: number) {
		super(makeDeck(['S', 'H', 'D', 'C']), opts, seed);
	}

	initial(): State {
		const order = shuffle(this.deck.map((c) => c.id), this.seed);
		const piles: State['piles'] = {};
		for (const id of this.pileIds) piles[id] = [];
		let next = 0;
		for (let row = 0; row < 7; row++) {
			for (let col = row; col < 7; col++) piles[TABLEAU[col]].push({ id: order[next++], up: col === row });
		}
		while (next < order.length) piles.stock.push({ id: order[next++], up: false });
		return { piles, noAuto: [], redeals: 0, wild: null, used: {} };
	}

	canPick(state: State, pile: string, index: number): boolean {
		const cards = state.piles[pile];
		const kind = this.kind(pile);
		if (kind === 'stock') return false;
		if (kind === 'waste' || kind === 'foundation') return index === cards.length - 1 && index >= 0;
		return this.isRun(state, pile, index, this.fits(state));
	}

	/** One rank down and the other color. A wild card fits either color, both ways. */
	protected fits(state: State) {
		return (lower: CardDef, upper: CardDef) =>
			lower.rank === upper.rank + 1 &&
			(isRed(lower.suit) !== isRed(upper.suit) || this.isWild(state, lower.id) || this.isWild(state, upper.id));
	}

	/** The cheat's wild card. Klonk adds its Wild upgrades. */
	protected isWild(state: State, id: number): boolean {
		return id === (state.wild ?? null);
	}

	protected canPlace(state: State, move: Move): boolean {
		const run = state.piles[move.from].length - move.index;
		const lead = this.card(state.piles[move.from][move.index].id);
		const kind = this.kind(move.to);
		if (kind === 'foundation') {
			if (run !== 1) return false;
			const top = this.top(state, move.to);
			if (!top) return lead.rank === 1;
			const under = this.card(top.id);
			return under.suit === lead.suit && under.rank === lead.rank - 1;
		}
		if (kind !== 'tableau') return false;
		const top = this.top(state, move.to);
		if (!top) return lead.rank === 13;
		return top.up && this.fits(state)(this.card(top.id), lead);
	}

	stock(state: State): StockResult | null {
		const stock = state.piles.stock;
		const waste = state.piles.waste;
		if (stock.length === 0 && waste.length === 0) return null;
		const next: State = {
			...state,
			piles: { ...state.piles, stock: stock.map((c) => ({ ...c })), waste: waste.map((c) => ({ ...c })) },
			noAuto: state.noAuto.slice(),
		};
		if (stock.length === 0) {
			next.piles.stock = next.piles.waste.reverse().map((c) => ({ id: c.id, up: false }));
			next.piles.waste = [];
			next.redeals++;
			return { state: next, kind: 'redeal' };
		}
		const count = Math.min(this.opts.draw, stock.length);
		for (let i = 0; i < count; i++) {
			const card = next.piles.stock.pop()!;
			next.piles.waste.push({ id: card.id, up: true });
		}
		return { state: next, kind: 'draw' };
	}

	autoMove(state: State): Move | null {
		return this.safeHome(state, ['waste', ...TABLEAU]);
	}

	isWon(state: State): boolean {
		return FOUNDATIONS.every((f) => state.piles[f].length === 13);
	}

	canFinish(state: State): boolean {
		if (state.piles.stock.length || state.piles.waste.length) return false;
		return TABLEAU.every((t) => state.piles[t].every((c) => c.up));
	}

	protected scoreMove(state: State, move: Move): number {
		const fromKind = this.kind(move.from);
		const toKind = this.kind(move.to);
		if (fromKind === 'foundation') return 0; // legal, but never the best advice
		if (toKind === 'foundation') return 100 + (this.revealsCard(state, move) ? 20 : 0);
		if (fromKind === 'waste') {
			const lead = this.card(state.piles.waste[move.index].id);
			return lead.rank === 13 ? 45 : 50;
		}
		// Tableau to tableau.
		if (this.revealsCard(state, move)) return 80 + this.hiddenUnder(state, move);
		if (move.index === 0) {
			// Emptying a column only helps when a King is waiting for it.
			const lead = this.card(state.piles[move.from][0].id);
			if (lead.rank === 13) return 0;
			return this.kingWaiting(state) ? 30 : 0;
		}
		// The run already sits on a fine parent. Only worth it if that frees a card for home.
		const below = state.piles[move.from][move.index - 1];
		return this.foundationFor(state, below.id) ? 60 : 0;
	}

	private kingWaiting(state: State): boolean {
		const waste = this.top(state, 'waste');
		if (waste && this.card(waste.id).rank === 13) return true;
		return TABLEAU.some((t) => {
			const cards = state.piles[t];
			const i = cards.findIndex((c) => c.up);
			return i > 0 && this.card(cards[i].id).rank === 13;
		});
	}

	protected stockHint(state: State): Hint | null {
		if (state.piles.stock.length) return { kind: 'stock', score: 5, text: 'Draw from the stock' };
		if (state.piles.waste.length > 0) return { kind: 'stock', score: 4, text: 'Turn the waste back over' };
		return null;
	}

	// ---------- hidden cheats ----------

	private use(state: State, id: CheatId) {
		state.used = { ...state.used, [id]: (state.used?.[id] ?? 0) + 1 };
	}

	/** A lone card: the only card in a column, or the top of the waste. */
	override canTuck(state: State, pile: string): boolean {
		if (this.cheatsLeft(state, 'tuck') < 1) return false;
		const cards = state.piles[pile];
		if (this.kind(pile) === 'waste') return cards.length > 0 && state.piles.stock.length > 0;
		return this.kind(pile) === 'tableau' && cards.length === 1 && cards[0].up;
	}

	/** The card goes face down under the stock, then the next stock card is dealt. */
	override tuck(state: State, pile: string): State | null {
		if (!this.canTuck(state, pile)) return null;
		const next = cloneState(state);
		const card = next.piles[pile].pop()!;
		next.piles.stock.unshift({ id: card.id, up: false });
		const dealt = next.piles.stock.pop()!;
		next.piles.waste.push({ id: dealt.id, up: true });
		next.noAuto = next.noAuto.filter((id) => id !== card.id);
		this.use(next, 'tuck');
		return next;
	}

	override canWild(state: State, pile: string, index: number): boolean {
		if (this.cheatsLeft(state, 'wild') < 1 || state.wild != null) return false;
		const cards = state.piles[pile];
		const kind = this.kind(pile);
		if (kind === 'waste') return index === cards.length - 1 && index >= 0;
		return kind === 'tableau' && index >= 0 && index < cards.length && cards[index].up;
	}

	override makeWild(state: State, pile: string, index: number): State | null {
		if (!this.canWild(state, pile, index)) return null;
		const next = cloneState(state);
		next.wild = state.piles[pile][index].id;
		this.use(next, 'wild');
		return next;
	}

	override canReshuffle(state: State): boolean {
		return this.cheatsLeft(state, 'reshuffle') > 0 && state.piles.stock.length + state.piles.waste.length > 1;
	}

	/** The stock and waste are shuffled together, face down. The tableau does not change. */
	override reshuffle(state: State, seed: number): State | null {
		if (!this.canReshuffle(state)) return null;
		const next = cloneState(state);
		const ids = [...next.piles.stock, ...next.piles.waste].map((c) => c.id);
		next.piles.stock = shuffle(ids, seed).map((id) => ({ id, up: false }));
		next.piles.waste = [];
		this.use(next, 'reshuffle');
		return next;
	}

	private hasUsefulMove(state: State): boolean {
		return this.hints(state).some((h) => h.kind === 'move');
	}

	/** True when the waste top can go somewhere. */
	private wastePlays(state: State): boolean {
		const waste = state.piles.waste;
		return waste.length > 0 && this.targets(state, 'waste', waste.length - 1).length > 0;
	}

	override isStuck(state: State): boolean {
		if (this.hasUsefulMove(state)) return false;
		// Turn the whole stock, and the waste back over, looking for a card that plays.
		const total = state.piles.stock.length + state.piles.waste.length;
		let s = state;
		for (let step = 0; step < total * 2 + 2; step++) {
			const r = this.stock(s);
			if (!r) break;
			s = r.state;
			if (this.wastePlays(s)) return false;
		}
		return true;
	}

	override nudge(state: State, unfound: CheatId[]): { cheat: CheatId; pile: string; index: number } | null {
		for (const cheat of unfound) {
			if (this.cheatsLeft(state, cheat) < 1) continue;
			if (cheat === 'tuck') {
				const lone = TABLEAU.find((t) => this.canTuck(state, t)) ?? (this.canTuck(state, 'waste') ? 'waste' : null);
				if (lone) return { cheat, pile: lone, index: state.piles[lone].length - 1 };
			}
			if (cheat === 'reshuffle' && this.canReshuffle(state)) {
				return { cheat, pile: 'stock', index: state.piles.stock.length - 1 }; // -1: the empty slot wiggles
			}
			if (cheat === 'wild') {
				const spot = this.wildSpot(state);
				if (spot) return { cheat, ...spot };
			}
		}
		return null;
	}

	/** A face-up card that would have a move if it were wild. */
	private wildSpot(state: State): { pile: string; index: number } | null {
		const spots: { pile: string; index: number }[] = [];
		const waste = state.piles.waste;
		if (waste.length) spots.push({ pile: 'waste', index: waste.length - 1 });
		for (const t of TABLEAU) {
			const cards = state.piles[t];
			const first = cards.findIndex((c) => c.up);
			if (first < 0) continue;
			spots.push({ pile: t, index: first });
			if (cards.length - 1 !== first) spots.push({ pile: t, index: cards.length - 1 });
		}
		for (const spot of spots) {
			const wild = this.makeWild(state, spot.pile, spot.index);
			if (wild && this.hasUsefulMove(wild)) return spot;
		}
		return null;
	}
}
