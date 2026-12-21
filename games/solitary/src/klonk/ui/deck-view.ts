import type { State } from '../../core/types.ts';
import { isRed, RANK_SHORT } from '../../core/cards.ts';
import { openDialog } from '../../ui/dialogs.ts';
import { suitIcon } from '../../ui/icons.ts';
import { UPGRADES } from '../data/upgrades.ts';
import { bossOf, type RunState } from '../run.ts';

// Your deck: all 52 cards by suit, with upgrades marked. On a table it also shows where each card is.

const SUITS = ['S', 'H', 'D', 'C'] as const;
const esc = (text: string) => text.replace(/[&<>"]/g, (ch) => `&#${ch.charCodeAt(0)};`);

type Where = 'home' | 'up' | 'down' | 'stock';

function whereAll(state: State | null): Map<number, Where> {
	const where = new Map<number, Where>();
	if (!state) return where;
	for (const [pile, cards] of Object.entries(state.piles)) {
		for (const c of cards) {
			if (/^f\d/.test(pile)) where.set(c.id, 'home');
			else if (pile === 'stock' || pile === 'waste') where.set(c.id, 'stock');
			else where.set(c.id, c.up ? 'up' : 'down');
		}
	}
	return where;
}

const WHERE_TEXT: Record<Where, string> = { home: 'home', up: 'face up', down: 'face down', stock: 'in the stock' };

/** Open the deck sheet. Pass the table's state to show where each card is. */
export function openDeck(run: RunState, state: State | null) {
	const where = whereAll(state);
	const upgraded = Object.entries(run.upgrades);
	const blind = Boolean(state) && bossOf(run)?.effect.kind === 'blindfold';
	const rows = SUITS.map((suit, s) => {
		const cells = [];
		for (let rank = 1; rank <= 13; rank++) {
			const id = s * 13 + rank - 1;
			const up = run.upgrades[id];
			const at = where.get(id);
			const label = `${RANK_SHORT[rank]}${up ? `, ${UPGRADES[up]?.name ?? up}` : ''}${at ? `, ${WHERE_TEXT[at]}` : ''}`;
			cells.push(
				`<li class="deck-card${isRed(suit) ? ' is-red' : ''}${up ? ` is-up up-chip--${up}` : ''}${at ? ` at-${at}` : ''}" aria-label="${esc(label)}"><b>${RANK_SHORT[rank]}</b></li>`,
			);
		}
		return `<div class="deck-row"><span class="deck-row__suit${isRed(suit) ? ' is-red' : ''}">${suitIcon(suit, 'deck-row__pip')}</span><ul>${cells.join('')}</ul></div>`;
	}).join('');
	const counts = new Map<string, number[]>();
	for (const [card, up] of upgraded) counts.set(up, [...(counts.get(up) ?? []), Number(card)]);
	const legend = [...counts.entries()]
		.map(([up, cards]) => {
			const def = UPGRADES[up];
			return `<li class="deck-key"><span class="deck-key__chip up-chip--${up}">${esc(def?.name ?? up)} × ${cards.length}</span><small>${esc(def?.text ?? '')}</small></li>`;
		})
		.join('');
	const dialog = openDialog({
		title: 'Your deck',
		className: 'dialog--klonk dialog--deck',
		body: `
			<p class="dialog__lead">${upgraded.length ? `${upgraded.length} upgraded card${upgraded.length > 1 ? 's' : ''}. Marks show on the table once a card is face up.` : 'No upgraded cards yet. Upgrade packs in the shop add them.'}</p>
			${blind ? '<p class="dialog__note">Blindfold: marks are hidden on the table this time.</p>' : ''}
			<div class="deck-grid">${rows}</div>
			${state ? '<p class="deck-where"><span class="at-home">Home</span><span class="at-down">Face down</span><span class="at-stock">Stock</span></p>' : ''}
			${legend ? `<ul class="deck-keys">${legend}</ul>` : ''}
			<div class="dialog__actions"><button class="btn btn--primary" data-close autofocus>Close</button></div>`,
	});
	dialog.el.querySelector('[data-close]')!.addEventListener('click', dialog.close);
}
