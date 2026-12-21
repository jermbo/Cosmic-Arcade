import { sfx, unlockAudio } from '../../audio/sfx.ts';
import { isRed, makeDeck, RANK_SHORT } from '../../core/cards.ts';
import { openDialog } from '../../ui/dialogs.ts';
import { icon, suitIcon } from '../../ui/icons.ts';
import { CHARMS } from '../data/charms.ts';
import { NUMBERS } from '../data/numbers.ts';
import { packName, PACKS } from '../data/packs.ts';
import { TRICKS } from '../data/tricks.ts';
import { UPGRADES } from '../data/upgrades.ts';
import { bossOf, charmSellValue, isBoss, openPack, tableName, targetFor, type PackOption, type RunState } from '../run.ts';
import { saveRun } from '../save.ts';
import { openDeck } from './deck-view.ts';

const DECK = makeDeck(['S', 'H', 'D', 'C']);
const esc = (text: string) => text.replace(/[&<>"]/g, (ch) => `&#${ch.charCodeAt(0)};`);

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

/** The shop between tables: 3 packs, your Charms (to sell), your Tricks and upgraded cards. */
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
		this.el.addEventListener('click', (e) => {
			const target = (e.target as HTMLElement).closest<HTMLElement>('[data-act]');
			if (!target) return;
			unlockAudio();
			const act = target.dataset.act;
			if (act === 'pause') this.hooks.pause();
			if (act === 'deck') openDeck(this.run, null);
			if (act === 'next') this.hooks.next();
			if (act === 'buy') this.buy(Number(target.dataset.i));
			if (act === 'sell') this.confirmSell(target.dataset.id!);
			if (act === 'charm') this.showCharm(target.dataset.id!);
		});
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

	private render() {
		const run = this.run;
		const shop = run.shop!;
		const boss = isBoss(run.index) ? bossOf(run) : null;
		const packs = shop.packs
			.map((offer, i) => {
				const pack = PACKS[offer.id];
				if (!pack) return '';
				const short = run.coins < pack.price;
				return `
				<article class="pack pack--${pack.kind} pack--${pack.size}${offer.bought ? ' is-sold' : ''}">
					<div class="pack__face" aria-hidden="true"><span>${pack.size === 'foil' ? '★' : pack.show}</span></div>
					<h3 class="pack__name">${packName(pack)}</h3>
					<p class="pack__what">${PACK_BLURB[pack.kind]}. See ${pack.show}, keep 1.${pack.size === 'foil' ? ' Rarer cards only.' : ''}</p>
					<button class="btn ${offer.bought ? '' : 'btn--primary'} pack__buy" data-act="buy" data-i="${i}" ${offer.bought || short ? 'disabled' : ''}>
						${offer.bought ? 'Sold' : `Buy · ${pack.price} Coins`}
					</button>
				</article>`;
			})
			.join('');
		const charms = run.charms.length
			? run.charms
					.map((id) => {
						const charm = CHARMS[id];
						if (!charm) return '';
						return `<li class="owned owned--${charm.rarity}">
							<button class="owned__main" data-act="charm" data-id="${id}"><b>${esc(charm.name)}</b><small>${esc(charm.text)}</small></button>
							<button class="btn btn--small owned__sell" data-act="sell" data-id="${id}">Sell · ${charmSellValue(id)}</button>
						</li>`;
					})
					.join('')
			: `<li class="owned owned--none">No Charms yet. Charm packs have them.</li>`;
		const tricks = run.tricks.length
			? run.tricks.map((id) => `<li class="owned"><div class="owned__main"><b>${esc(TRICKS[id]?.name ?? id)}</b><small>${esc(TRICKS[id]?.text ?? '')}</small></div></li>`).join('')
			: `<li class="owned owned--none">No Tricks yet.</li>`;
		const upgraded = Object.entries(run.upgrades);
		const cards = upgraded.length
			? upgraded.map(([card, up]) => `<li class="up-chip up-chip--${up}">${cardTag(Number(card))}<span>${esc(UPGRADES[up]?.name ?? up)}</span></li>`).join('')
			: `<li class="owned owned--none">No upgraded cards yet.</li>`;
		this.el.innerHTML = `
			<header class="hud klonk-hud">
				<button class="hud-btn hud-btn--pause" data-act="pause" aria-label="Pause (P)">${icon('pause')}<span>Menu</span></button>
				<div class="kh-goal"><small>Between tables</small><b>Shop</b></div>
				<div class="kh-stat kh-stat--coins"><small>Coins</small><b>${run.coins}</b></div>
			</header>
			<div class="shop__scroll">
				<div class="shop__body">
					${this.coach ? `<div class="coach coach--shop" role="status"><p class="coach__text">${esc(this.coach)}</p></div>` : ''}
					<section class="shop__next${boss ? ' is-boss' : ''}">
						<p><small>Next</small><b>${tableName(run)}</b> · target <b>${targetFor(run.index)}</b></p>
						${boss ? `<p class="shop__boss"><span class="stamp">Boss</span> <b>${esc(boss.name)}</b>: ${esc(boss.text)}</p>` : ''}
					</section>
					<h2 class="shop__h">Packs</h2>
					<div class="packs">${packs}</div>
					<h2 class="shop__h">Charms <small>${run.charms.length} / ${NUMBERS.charmSlots}</small></h2>
					<ul class="owned-list">${charms}</ul>
					<h2 class="shop__h">Tricks <small>${run.tricks.length} / ${NUMBERS.trickSlots}</small></h2>
					<ul class="owned-list">${tricks}</ul>
					<h2 class="shop__h">Upgraded cards <button class="btn btn--small shop__deck" data-act="deck">See deck</button></h2>
					<ul class="up-list">${cards}</ul>
					<button class="btn btn--primary btn--block shop__go" data-act="next">Next table</button>
				</div>
			</div>`;
	}

	private buy(i: number) {
		const run = this.run;
		const shop = run.shop!;
		const offer = shop.packs[i];
		const pack = offer && PACKS[offer.id];
		if (!pack || offer.bought || run.coins < pack.price || shop.open) return;
		run.coins -= pack.price;
		offer.bought = true;
		shop.open = { pack: offer.id, options: openPack(run, pack) };
		saveRun(run);
		sfx.newDeal();
		this.render();
		this.openPicker();
	}

	/** The cards in the open pack. Pick one, or skip. */
	private openPicker() {
		const run = this.run;
		const open = run.shop?.open;
		if (!open) return;
		const pack = PACKS[open.pack];
		const tiles = open.options
			.map((option, i) => {
				if (option.kind === 'charm') {
					const charm = CHARMS[option.id];
					return `<button class="pick pick--${charm.rarity}" data-pick="${i}"><small>Charm · ${charm.rarity}</small><b>${esc(charm.name)}</b><span>${esc(charm.text)}</span></button>`;
				}
				if (option.kind === 'trick') {
					const trick = TRICKS[option.id];
					return `<button class="pick pick--${trick.rarity}" data-pick="${i}"><small>Trick · ${trick.rarity}</small><b>${esc(trick.name)}</b><span>${esc(trick.text)}</span></button>`;
				}
				const upgrade = UPGRADES[option.id];
				const had = run.upgrades[option.card];
				return `<button class="pick pick--${upgrade.rarity} pick--up up-chip--${option.id}" data-pick="${i}"><small>Upgrade · ${upgrade.rarity}</small><b>${esc(upgrade.name)} ${cardTag(option.card)}</b><span>${esc(upgrade.text)}${had ? ` Replaces its ${esc(UPGRADES[had]?.name ?? had)}.` : ''}</span></button>`;
			})
			.join('');
		const dialog = openDialog({
			title: pack ? packName(pack) : 'Pack',
			className: 'dialog--klonk dialog--pack',
			dismissable: false,
			body: `
				<p class="dialog__lead">Keep one.</p>
				<div class="picks">${tiles}</div>
				<div class="dialog__actions"><button class="btn" data-skip>Skip</button></div>`,
		});
		dialog.el.addEventListener('click', (e) => {
			const el = e.target as HTMLElement;
			if (el.closest('[data-skip]')) {
				dialog.close();
				this.closePack();
				return;
			}
			const pick = el.closest<HTMLElement>('[data-pick]');
			if (!pick) return;
			const option = open.options[Number(pick.dataset.pick)];
			dialog.close();
			this.take(option);
		});
	}

	private closePack() {
		this.run.shop!.open = null;
		saveRun(this.run);
		this.render();
		this.focus();
	}

	private take(option: PackOption) {
		const run = this.run;
		if (option.kind === 'charm') {
			if (run.charms.length >= NUMBERS.charmSlots) {
				this.makeRoom('charm', option);
				return;
			}
			run.charms.push(option.id);
		} else if (option.kind === 'trick') {
			if (run.tricks.length >= NUMBERS.trickSlots) {
				this.makeRoom('trick', option);
				return;
			}
			run.tricks.push(option.id);
		} else run.upgrades[option.card] = option.id;
		sfx.coins(3);
		this.closePack();
	}

	/** Slots are full: sell a Charm or drop a Trick for the new one, or skip it. */
	private makeRoom(kind: 'charm' | 'trick', option: PackOption) {
		const run = this.run;
		const list = kind === 'charm' ? run.charms : run.tricks;
		const rows = list
			.map((id, i) => {
				const def = kind === 'charm' ? CHARMS[id] : TRICKS[id];
				const action = kind === 'charm' ? `Sell · ${charmSellValue(id)}` : 'Drop';
				return `<li class="owned"><div class="owned__main"><b>${esc(def?.name ?? id)}</b><small>${esc(def?.text ?? '')}</small></div><button class="btn btn--small" data-swap="${i}">${action}</button></li>`;
			})
			.join('');
		const name = kind === 'charm' ? CHARMS[option.id]?.name : TRICKS[option.id]?.name;
		const dialog = openDialog({
			title: kind === 'charm' ? 'Charm slots full' : 'Trick slots full',
			className: 'dialog--klonk',
			dismissable: false,
			body: `
				<p class="dialog__lead">${kind === 'charm' ? 'Sell a Charm' : 'Drop a Trick'} to make room for <b>${esc(name ?? '')}</b>, or skip it.</p>
				<ul class="owned-list">${rows}</ul>
				<div class="dialog__actions"><button class="btn" data-skip>Skip ${esc(name ?? '')}</button></div>`,
		});
		dialog.el.addEventListener('click', (e) => {
			const el = e.target as HTMLElement;
			if (el.closest('[data-skip]')) {
				dialog.close();
				this.closePack();
				return;
			}
			const swap = el.closest<HTMLElement>('[data-swap]');
			if (!swap) return;
			const i = Number(swap.dataset.swap);
			if (kind === 'charm') {
				run.coins += charmSellValue(run.charms[i]);
				run.charms.splice(i, 1, option.id);
			} else run.tricks.splice(i, 1, option.id);
			dialog.close();
			sfx.coins(3);
			this.closePack();
		});
	}

	private confirmSell(id: string) {
		const charm = CHARMS[id];
		if (!charm) return;
		const value = charmSellValue(id);
		const dialog = openDialog({
			title: `Sell ${charm.name}?`,
			className: 'dialog--klonk',
			body: `
				<p class="dialog__lead">${esc(charm.text)}</p>
				<p class="dialog__note">It sells for ${value} Coin${value === 1 ? '' : 's'}.</p>
				<div class="dialog__actions">
					<button class="btn" data-a="keep" autofocus>Keep it</button>
					<button class="btn btn--primary" data-a="sell">Sell</button>
				</div>`,
		});
		dialog.el.addEventListener('click', (e) => {
			const action = (e.target as HTMLElement).closest<HTMLElement>('[data-a]')?.dataset.a;
			if (action === 'keep') dialog.close();
			if (action === 'sell') {
				const run = this.run;
				run.charms = run.charms.filter((c) => c !== id);
				run.coins += value;
				saveRun(run);
				dialog.close();
				sfx.coins(2);
				this.render();
			}
		});
	}

	private showCharm(id: string) {
		const charm = CHARMS[id];
		if (!charm) return;
		const dialog = openDialog({
			title: charm.name,
			className: 'dialog--klonk dialog--item',
			body: `
				<p class="item__tag item__tag--${charm.rarity}">Charm · ${charm.rarity}</p>
				<p class="dialog__lead">${esc(charm.text)}</p>
				<div class="dialog__actions"><button class="btn btn--primary" data-close autofocus>OK</button></div>`,
		});
		dialog.el.querySelector('[data-close]')!.addEventListener('click', dialog.close);
	}
}
