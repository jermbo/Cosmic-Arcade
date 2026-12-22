import { sfx, unlockAudio } from '../../audio/sfx.ts';
import { isRed, makeDeck, RANK_SHORT } from '../../core/cards.ts';
import { openDialog } from '../../ui/dialogs.ts';
import { icon, suitIcon } from '../../ui/icons.ts';
import { CHARMS } from '../data/charms.ts';
import { NUMBERS } from '../data/numbers.ts';
import { packName, PACKS } from '../data/packs.ts';
import { TRICKS } from '../data/tricks.ts';
import { UPGRADES } from '../data/upgrades.ts';
import { bossOf, isBoss, tableName, targetFor, type PackOption, type RunState } from '../run.ts';
import { saveRun } from '../save.ts';
import { buyPack, charmSellValue, closePack, sellCharm, slotsOf, swapInto, takeOption, type SlotKind } from '../shop.ts';
import { openDeck } from './deck-view.ts';
import { esc } from './html.ts';
import { confirmSellCharm, showCharmInfo } from './item-dialogs.ts';

const DECK = makeDeck(['S', 'H', 'D', 'C']);

/** A card's short label with its suit shape: "Q♠" as text and an icon. */
export function cardTag(id: number): string {
	const card = DECK[id];
	return `<span class="ctag ${isRed(card.suit) ? 'ctag--red' : ''}"><b>${RANK_SHORT[card.rank]}</b>${suitIcon(card.suit, 'ctag__pip')}</span>`;
}

const PACK_BLURB = { charm: 'Passive effects that stay', trick: 'One-use moves', upgrade: 'Upgrades on your cards' };

export interface ShopHooks {
	pause(): void;
	next(): void;
}

/** The shop screen between tables: 3 packs, your Charms (to sell), your Tricks and upgraded cards. */
export class ShopView {
	readonly el: HTMLElement;
	run!: RunState;
	/** The tutorial's note at the top of the shop. */
	coach: string | null = null;
	private hooks: ShopHooks;

	constructor(hooks: ShopHooks) {
		this.hooks = hooks;
		this.el = document.createElement('section');
		this.el.className = 'klonk-shop';
		this.el.hidden = true;
		this.el.addEventListener('click', (e) => this.onClick(e));
	}

	show(run: RunState) {
		this.run = run;
		this.render();
		// A pack bought but not picked from (the app closed): open it again.
		if (run.shop?.open) this.openPicker();
	}

	focus() {
		this.el.querySelector<HTMLElement>('[data-act="buy"]:not(:disabled), [data-act="next"]')?.focus({ preventScroll: true });
	}

	private onClick(e: MouseEvent) {
		const target = (e.target as HTMLElement).closest<HTMLElement>('[data-act]');
		if (!target) return;
		unlockAudio();
		const id = target.dataset.id ?? '';
		const actions: Record<string, () => void> = {
			pause: () => this.hooks.pause(),
			deck: () => openDeck(this.run, null),
			next: () => this.hooks.next(),
			buy: () => this.buy(Number(target.dataset.i)),
			sell: () => confirmSellCharm(id, () => this.sell(id)),
			charm: () => showCharmInfo(id),
		};
		actions[target.dataset.act ?? '']?.();
	}

	// ---------- drawing ----------

	private render() {
		const run = this.run;
		this.el.innerHTML = `
			<header class="hud klonk-hud">
				<button class="hud-btn hud-btn--pause" data-act="pause" aria-label="Pause (P)">${icon('pause')}<span>Menu</span></button>
				<div class="kh-goal"><small>Between tables</small><b>Shop</b></div>
				<div class="kh-stat kh-stat--coins"><small>Coins</small><b>${run.coins}</b></div>
			</header>
			<div class="shop__scroll">
				<div class="shop__body">
					${this.coach ? `<div class="coach coach--shop" role="status"><p class="coach__text">${esc(this.coach)}</p></div>` : ''}
					${this.nextTableHtml()}
					<h2 class="shop__h">Packs</h2>
					<div class="packs">${this.packsHtml()}</div>
					<h2 class="shop__h">Charms <small>${run.charms.length} / ${NUMBERS.charmSlots}</small></h2>
					<ul class="owned-list">${this.charmsHtml()}</ul>
					<h2 class="shop__h">Tricks <small>${run.tricks.length} / ${NUMBERS.trickSlots}</small></h2>
					<ul class="owned-list">${this.tricksHtml()}</ul>
					<h2 class="shop__h">Upgraded cards <button class="btn btn--small shop__deck" data-act="deck">See deck</button></h2>
					<ul class="up-list">${this.upgradesHtml()}</ul>
					<button class="btn btn--primary btn--block shop__go" data-act="next">Next table</button>
				</div>
			</div>`;
	}

	private nextTableHtml(): string {
		const run = this.run;
		const boss = isBoss(run.index) ? bossOf(run) : null;
		return `
			<section class="shop__next${boss ? ' is-boss' : ''}">
				<p><small>Next</small><b>${tableName(run)}</b> · target <b>${targetFor(run.index)}</b></p>
				${boss ? `<p class="shop__boss"><span class="stamp">Boss</span> <b>${esc(boss.name)}</b>: ${esc(boss.text)}</p>` : ''}
			</section>`;
	}

	private packsHtml(): string {
		const run = this.run;
		const offers = run.shop?.packs ?? [];
		return offers
			.map((offer, slot) => {
				const pack = PACKS[offer.id];
				if (!pack) return '';
				const foil = pack.size === 'foil';
				const canBuy = !offer.bought && run.coins >= pack.price;
				return `
				<article class="pack pack--${pack.kind} pack--${pack.size}${offer.bought ? ' is-sold' : ''}">
					<div class="pack__face" aria-hidden="true"><span>${foil ? '★' : pack.show}</span></div>
					<h3 class="pack__name">${packName(pack)}</h3>
					<p class="pack__what">${PACK_BLURB[pack.kind]}. See ${pack.show}, keep 1.${foil ? ' Rarer cards only.' : ''}</p>
					<button class="btn ${offer.bought ? '' : 'btn--primary'} pack__buy" data-act="buy" data-i="${slot}" ${canBuy ? '' : 'disabled'}>
						${offer.bought ? 'Sold' : `Buy · ${pack.price} Coins`}
					</button>
				</article>`;
			})
			.join('');
	}

	private charmsHtml(): string {
		const rows = this.run.charms.map((id) => {
			const charm = CHARMS[id];
			if (!charm) return '';
			return `<li class="owned owned--${charm.rarity}">
				<button class="owned__main" data-act="charm" data-id="${id}"><b>${esc(charm.name)}</b><small>${esc(charm.text)}</small></button>
				<button class="btn btn--small owned__sell" data-act="sell" data-id="${id}">Sell · ${charmSellValue(id)}</button>
			</li>`;
		});
		return rows.join('') || `<li class="owned owned--none">No Charms yet. Charm packs have them.</li>`;
	}

	private tricksHtml(): string {
		const rows = this.run.tricks.map((id) => {
			const trick = TRICKS[id];
			return `<li class="owned"><div class="owned__main"><b>${esc(trick?.name ?? id)}</b><small>${esc(trick?.text ?? '')}</small></div></li>`;
		});
		return rows.join('') || `<li class="owned owned--none">No Tricks yet.</li>`;
	}

	private upgradesHtml(): string {
		const rows = Object.entries(this.run.upgrades).map(
			([card, up]) => `<li class="up-chip up-chip--${up}">${cardTag(Number(card))}<span>${esc(UPGRADES[up]?.name ?? up)}</span></li>`,
		);
		return rows.join('') || `<li class="owned owned--none">No upgraded cards yet.</li>`;
	}

	// ---------- buying and taking ----------

	private buy(slot: number) {
		if (!buyPack(this.run, slot)) return;
		saveRun(this.run);
		sfx.newDeal();
		this.render();
		this.openPicker();
	}

	/** The choices in the open pack. Keep one, or skip. */
	private openPicker() {
		const open = this.run.shop?.open;
		if (!open) return;
		const pack = PACKS[open.pack];
		const dialog = openDialog({
			title: pack ? packName(pack) : 'Pack',
			className: 'dialog--klonk dialog--pack',
			dismissable: false,
			body: `
				<p class="dialog__lead">Keep one.</p>
				<div class="picks">${open.options.map((option, i) => this.pickTile(option, i)).join('')}</div>
				<div class="dialog__actions"><button class="btn" data-skip>Skip</button></div>`,
		});
		dialog.el.addEventListener('click', (e) => {
			const el = e.target as HTMLElement;
			const pick = el.closest<HTMLElement>('[data-pick]');
			if (!pick && !el.closest('[data-skip]')) return;
			dialog.close();
			if (pick) this.take(open.options[Number(pick.dataset.pick)]);
			else this.finishPack();
		});
	}

	private pickTile(option: PackOption, i: number): string {
		const tile = (rarity: string, extraClass: string, tag: string, name: string, text: string) =>
			`<button class="pick pick--${rarity}${extraClass}" data-pick="${i}"><small>${tag}</small><b>${name}</b><span>${text}</span></button>`;
		if (option.kind === 'upgrade') {
			const upgrade = UPGRADES[option.id];
			const had = this.run.upgrades[option.card];
			const replaces = had ? ` Replaces its ${esc(UPGRADES[had]?.name ?? had)}.` : '';
			const name = `${esc(upgrade.name)} ${cardTag(option.card)}`;
			return tile(upgrade.rarity, ` pick--up up-chip--${option.id}`, `Upgrade · ${upgrade.rarity}`, name, esc(upgrade.text) + replaces);
		}
		const def = option.kind === 'charm' ? CHARMS[option.id] : TRICKS[option.id];
		const kindName = option.kind === 'charm' ? 'Charm' : 'Trick';
		return tile(def.rarity, '', `${kindName} · ${def.rarity}`, esc(def.name), esc(def.text));
	}

	private take(option: PackOption) {
		const result = takeOption(this.run, option);
		if (result === 'full' && option.kind !== 'upgrade') {
			this.makeRoom(option.kind, option.id);
			return;
		}
		sfx.coins(3);
		this.finishPack();
	}

	/** The slots are full: sell a Charm or drop a Trick for the new one, or skip it. */
	private makeRoom(kind: SlotKind, newId: string) {
		const defs = kind === 'charm' ? CHARMS : TRICKS;
		const name = esc(defs[newId]?.name ?? newId);
		const rows = slotsOf(this.run, kind)
			.map((id, slot) => {
				const button = kind === 'charm' ? `Sell · ${charmSellValue(id)}` : 'Drop';
				return `<li class="owned"><div class="owned__main"><b>${esc(defs[id]?.name ?? id)}</b><small>${esc(defs[id]?.text ?? '')}</small></div><button class="btn btn--small" data-swap="${slot}">${button}</button></li>`;
			})
			.join('');
		const dialog = openDialog({
			title: kind === 'charm' ? 'Charm slots full' : 'Trick slots full',
			className: 'dialog--klonk',
			dismissable: false,
			body: `
				<p class="dialog__lead">${kind === 'charm' ? 'Sell a Charm' : 'Drop a Trick'} to make room for <b>${name}</b>, or skip it.</p>
				<ul class="owned-list">${rows}</ul>
				<div class="dialog__actions"><button class="btn" data-skip>Skip ${name}</button></div>`,
		});
		dialog.el.addEventListener('click', (e) => {
			const el = e.target as HTMLElement;
			const swap = el.closest<HTMLElement>('[data-swap]');
			if (!swap && !el.closest('[data-skip]')) return;
			dialog.close();
			if (swap) {
				swapInto(this.run, kind, Number(swap.dataset.swap), newId);
				sfx.coins(3);
			}
			this.finishPack();
		});
	}

	private finishPack() {
		closePack(this.run);
		saveRun(this.run);
		this.render();
		this.focus();
	}

	private sell(id: string) {
		sellCharm(this.run, id);
		saveRun(this.run);
		sfx.coins(2);
		this.render();
	}
}
