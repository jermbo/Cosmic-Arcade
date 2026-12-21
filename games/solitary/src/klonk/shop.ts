import { CHARMS } from './data/charms.ts';
import { NUMBERS, type Rarity } from './data/numbers.ts';
import { PACKS, type PackDef } from './data/packs.ts';
import { TRICKS } from './data/tricks.ts';
import { UPGRADES } from './data/upgrades.ts';
import type { PackOption, RunState, ShopState } from './run.ts';

// The shop between tables: which packs it offers, what is inside a pack, and buying, taking and selling.
// No DOM: the shop view calls these and draws the result.

function weighted<T>(items: T[], weight: (item: T) => number, random: () => number): T | null {
	const total = items.reduce((sum, item) => sum + Math.max(0, weight(item)), 0);
	if (total <= 0) return null;
	let roll = random() * total;
	for (const item of items) {
		roll -= Math.max(0, weight(item));
		if (roll < 0) return item;
	}
	return items[items.length - 1];
}

export function rollShop(random = Math.random): ShopState {
	const ids = Object.keys(PACKS);
	const packs: ShopState['packs'] = [];
	for (let i = 0; i < NUMBERS.packsInShop; i++) {
		const id = weighted(ids, (p) => PACKS[p].weight, random)!;
		packs.push({ id, bought: false });
	}
	return { packs, open: null };
}

/** Draws distinct items from a pool by rarity. */
function drawByRarity(
	pool: string[],
	rarity: (id: string) => Rarity,
	count: number,
	odds: Record<Rarity, number>,
	random: () => number,
): string[] {
	const left = pool.slice();
	const out: string[] = [];
	while (out.length < count && left.length) {
		const pick = weighted(left, (id) => odds[rarity(id)], random) ?? left[Math.floor(random() * left.length)];
		out.push(pick);
		left.splice(left.indexOf(pick), 1);
	}
	return out;
}

/** The choices inside a pack. */
export function openPack(run: RunState, pack: PackDef, random = Math.random): PackOption[] {
	const odds = pack.size === 'foil' ? NUMBERS.foilOdds : NUMBERS.packOdds;
	if (pack.kind === 'charm') {
		const pool = Object.keys(CHARMS).filter((id) => !run.charms.includes(id));
		return drawByRarity(pool, (id) => CHARMS[id].rarity, pack.show, odds, random).map((id) => ({ kind: 'charm', id }));
	}
	if (pack.kind === 'trick') {
		const pool = Object.keys(TRICKS);
		return drawByRarity(pool, (id) => TRICKS[id].rarity, pack.show, odds, random).map((id) => ({ kind: 'trick', id }));
	}
	// Upgrades: each choice is an upgrade on a card. Cards already upgraded are left out when they can be.
	const kinds = drawByRarity(Object.keys(UPGRADES), (id) => UPGRADES[id].rarity, pack.show, odds, random);
	while (kinds.length < pack.show) kinds.push(weighted(Object.keys(UPGRADES), (id) => odds[UPGRADES[id].rarity], random)!);
	const plain = [...Array(52).keys()].filter((id) => !(id in run.upgrades));
	const cards = plain.length >= pack.show ? plain : [...Array(52).keys()];
	return kinds.map((id) => {
		const at = Math.floor(random() * cards.length);
		const card = cards.splice(at, 1)[0];
		return { kind: 'upgrade', id, card };
	});
}

export function charmSellValue(id: string): number {
	const charm = CHARMS[id];
	return charm ? Math.floor(NUMBERS.charmPrice[charm.rarity] * NUMBERS.sellRate) : 0;
}

/** Buy the pack in shop slot `slot`. Its choices are kept on the run until one is taken or skipped. */
export function buyPack(run: RunState, slot: number): boolean {
	const shop = run.shop;
	const offer = shop?.packs[slot];
	const pack = offer && PACKS[offer.id];
	if (!shop || !offer || !pack || offer.bought || shop.open || run.coins < pack.price) return false;
	run.coins -= pack.price;
	offer.bought = true;
	shop.open = { pack: offer.id, options: openPack(run, pack) };
	return true;
}

/** Close the open pack, taken from or skipped. */
export function closePack(run: RunState) {
	if (run.shop) run.shop.open = null;
}

export type SlotKind = 'charm' | 'trick';

export function slotsOf(run: RunState, kind: SlotKind): string[] {
	return kind === 'charm' ? run.charms : run.tricks;
}

export function slotsFull(run: RunState, kind: SlotKind): boolean {
	const size = kind === 'charm' ? NUMBERS.charmSlots : NUMBERS.trickSlots;
	return slotsOf(run, kind).length >= size;
}

/** Take a choice from the open pack. "full": the slots for it are full, so make room first. */
export function takeOption(run: RunState, option: PackOption): 'taken' | 'full' {
	if (option.kind === 'upgrade') {
		run.upgrades[option.card] = option.id;
		return 'taken';
	}
	if (slotsFull(run, option.kind)) return 'full';
	slotsOf(run, option.kind).push(option.id);
	return 'taken';
}

/** Put a new Charm or Trick in place of the one in `slot`. A Charm replaced this way is sold. */
export function swapInto(run: RunState, kind: SlotKind, slot: number, id: string) {
	if (kind === 'charm') run.coins += charmSellValue(run.charms[slot]);
	slotsOf(run, kind).splice(slot, 1, id);
}

export function sellCharm(run: RunState, id: string) {
	if (!run.charms.includes(id)) return;
	run.coins += charmSellValue(id);
	run.charms = run.charms.filter((c) => c !== id);
}
