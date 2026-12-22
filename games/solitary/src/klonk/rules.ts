import type { DealOptions, Move, State } from '../core/types.ts';
import { Klondike } from '../rules/klondike.ts';

/** The table rules that Charms, Tricks, upgrades and bosses change. The table updates them as it plays. */
export interface KlonkMods {
	/** Cards with the Wild upgrade. */
	wild: Set<number>;
	/** Cards with the Stone upgrade: they only go home. */
	stone: Set<number>;
	/** Kingmaker: any card goes in an empty column. */
	anyCardEmpty: boolean;
	/** Boss: empty columns stay empty. */
	lockedDoors: boolean;
	/** Trick: the next card placed on a column ignores color. */
	anyColor: boolean;
	/** Boss: more face-down cards in each column. */
	buried: number;
}

export function emptyMods(): KlonkMods {
	return { wild: new Set(), stone: new Set(), anyCardEmpty: false, lockedDoors: false, anyColor: false, buried: 0 };
}

/** Klondike with Klonk's twists on top. No hidden cheats. */
export class KlonkRules extends Klondike {
	override readonly hasCheats = false;
	readonly mods: KlonkMods;

	constructor(opts: DealOptions, seed: number, mods: KlonkMods) {
		super(opts, seed);
		this.mods = mods;
	}

	override initial(): State {
		const state = super.initial();
		// Buried: each column takes cards from the stock, face down, under the cards it has.
		for (let n = 0; n < this.mods.buried; n++) {
			for (let col = 0; col < 7; col++) {
				const card = state.piles.stock.pop();
				if (card) state.piles[`t${col}`].unshift({ id: card.id, up: false });
			}
		}
		return state;
	}

	protected override isWild(state: State, id: number): boolean {
		return super.isWild(state, id) || this.mods.wild.has(id);
	}

	protected override canPlace(state: State, move: Move): boolean {
		const toColumn = this.kind(move.to) === 'tableau';
		if (toColumn) {
			const run = state.piles[move.from].slice(move.index);
			if (run.some((c) => this.mods.stone.has(c.id))) return false;
			if (state.piles[move.to].length === 0) {
				if (this.mods.lockedDoors) return false;
				if (this.mods.anyCardEmpty) return true;
			}
		}
		if (super.canPlace(state, move)) return true;
		if (!toColumn || !this.mods.anyColor) return false;
		const top = this.top(state, move.to);
		if (!top || !top.up) return false;
		const lead = this.card(state.piles[move.from][move.index].id);
		return this.card(top.id).rank === lead.rank + 1;
	}
}
