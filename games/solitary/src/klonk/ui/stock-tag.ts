import type { Board } from '../../ui/board.ts';
import type { KlonkTable } from '../table.ts';

// The label on the empty stock: what a tap does now. "Turn over" (which ends the pass and cashes in),
// or "Last pass" when no turnover is left.

export class StockTag {
	readonly el: HTMLElement;

	constructor() {
		this.el = document.createElement('div');
		this.el.className = 'stock-tag';
		this.el.setAttribute('aria-hidden', 'true');
		this.el.hidden = true;
	}

	update(table: KlonkTable, board: Board) {
		const html = this.labelHtml(table);
		this.el.hidden = !html;
		if (!html || !board.layout) return;
		if (this.el.innerHTML !== html) this.el.innerHTML = html;
		const at = board.layout.piles.stock;
		this.el.style.transform = `translate(${at.x}px, ${at.y}px)`;
		this.el.classList.toggle('is-last', !table.canTurnOver());
	}

	private labelHtml(table: KlonkTable): string {
		const piles = table.session.state.piles;
		if (table.ended || piles.stock.length > 0) return '';
		if (table.canTurnOver()) {
			const value = table.streakValue();
			const cash = value ? `<small class="stock-tag__cash">+${value}</small>` : '';
			return `<b>Turn over</b><small>ends pass ${table.progress.pass}</small>${cash}`;
		}
		if (piles.waste.length || table.passesLeft === 0) return `<b>Last pass</b><small>no turnover</small>`;
		return '';
	}
}
