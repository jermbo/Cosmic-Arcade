import { isRed, RANK_SHORT, type Suit } from '../../core/cards.ts';
import type { State } from '../../core/types.ts';
import { suitIcon } from '../../ui/icons.ts';
import { UPGRADES } from '../data/upgrades.ts';
import { bossOf, type RunState } from '../run.ts';
import { actionDialog, esc, plural } from './html.ts';

// Your deck: all 52 cards by suit, with upgrades marked. On a table it also shows where each card is.

const SUITS: Suit[] = ['S', 'H', 'D', 'C'];

type Where = 'home' | 'up' | 'down' | 'stock';

const WHERE_TEXT: Record<Where, string> = { home: 'home', up: 'face up', down: 'face down', stock: 'in the stock' };

const cardId = (suit: Suit, rank: number) => SUITS.indexOf(suit) * 13 + rank - 1;

/** Where each card is on the table. */
function whereAll(state: State | null): Map<number, Where> {
	const where = new Map<number, Where>();
	if (!state) return where;
	for (const [pile, cards] of Object.entries(state.piles)) {
		for (const c of cards) where.set(c.id, whereOne(pile, c.up));
	}
	return where;
}

function whereOne(pile: string, up: boolean): Where {
	if (pile.startsWith('f')) return 'home';
	if (pile === 'stock' || pile === 'waste') return 'stock';
	return up ? 'up' : 'down';
}

function cardCell(run: RunState, suit: Suit, rank: number, at: Where | undefined): string {
	const up = run.upgrades[cardId(suit, rank)];
	const label = [RANK_SHORT[rank], up && (UPGRADES[up]?.name ?? up), at && WHERE_TEXT[at]].filter(Boolean).join(', ');
	const classes = ['deck-card', isRed(suit) && 'is-red', up && `is-up up-chip--${up}`, at && `at-${at}`].filter(Boolean).join(' ');
	return `<li class="${classes}" aria-label="${esc(label)}"><b>${RANK_SHORT[rank]}</b></li>`;
}

function suitRow(run: RunState, suit: Suit, where: Map<number, Where>): string {
	const cells = Array.from({ length: 13 }, (_, i) => cardCell(run, suit, i + 1, where.get(cardId(suit, i + 1))));
	const pip = `<span class="deck-row__suit${isRed(suit) ? ' is-red' : ''}">${suitIcon(suit, 'deck-row__pip')}</span>`;
	return `<div class="deck-row">${pip}<ul>${cells.join('')}</ul></div>`;
}

/** Each upgrade in the deck, how many cards have it, and what it does. */
function legend(run: RunState): string {
	const counts = new Map<string, number>();
	for (const up of Object.values(run.upgrades)) counts.set(up, (counts.get(up) ?? 0) + 1);
	const rows = [...counts].map(([up, count]) => {
		const def = UPGRADES[up];
		return `<li class="deck-key"><span class="deck-key__chip up-chip--${up}">${esc(def?.name ?? up)} × ${count}</span><small>${esc(def?.text ?? '')}</small></li>`;
	});
	return rows.length ? `<ul class="deck-keys">${rows.join('')}</ul>` : '';
}

/** Open the deck sheet. Pass the table's state to show where each card is. */
export function openDeck(run: RunState, state: State | null) {
	const upgraded = Object.keys(run.upgrades).length;
	const blind = Boolean(state) && bossOf(run)?.effect.kind === 'blindfold';
	const lead = upgraded
		? `${plural(upgraded, 'upgraded card')}. Marks show on the table once a card is face up.`
		: 'No upgraded cards yet. Upgrade packs in the shop add them.';
	const whereKey = state
		? '<p class="deck-where"><span class="at-home">Home</span><span class="at-down">Face down</span><span class="at-stock">Stock</span></p>'
		: '';
	const where = whereAll(state);
	actionDialog(
		{
			title: 'Your deck',
			className: 'dialog--klonk dialog--deck',
			body: `
				<p class="dialog__lead">${lead}</p>
				${blind ? '<p class="dialog__note">Blindfold: marks are hidden on the table this time.</p>' : ''}
				<div class="deck-grid">${SUITS.map((suit) => suitRow(run, suit, where)).join('')}</div>
				${whereKey}
				${legend(run)}`,
			actions: [{ id: 'close', label: 'Close', primary: true }],
		},
		{},
	);
}
