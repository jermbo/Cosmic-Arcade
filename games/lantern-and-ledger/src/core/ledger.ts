/** The part of the game that is saved: the shop, the gold, and the days. */
import { createRandom, type Random } from '../sculpt/random.ts';
import { itemOf, type ItemId } from './items.ts';
import type { RunGear } from './run.ts';
import { writeRequests, type Request } from './trade.ts';
import { nextLevel, valueOf, type Levels, type UpgradeId } from './upgrades.ts';

export const DEBT = 600;
export const TONIC_PRICE = 15;
export const MOST_TONICS = 3;
/** The ragman takes what does not fit on the shelves, for a part of its value. */
const RAGMAN_PAYS = 0.3;

export interface Night {
	sold: { item: ItemId; price: number }[];
	/** Who is at the counter: a place in the list of requests. */
	turn: number;
}

export interface Ledger {
	day: number;
	gold: number;
	stock: ItemId[];
	levels: Levels;
	tonics: number;
	isDebtPaid: boolean;
	seed: number;
	requests: Request[];
	/** Set while the shop is open. */
	night?: Night;
	/** What the last night brought, for the page in the morning. */
	lastNight?: { sold: number; earned: number; ragman: number };
}

export function newLedger(seed: number): Ledger {
	return {
		day: 1, gold: 0, stock: ['tincture', 'goblet'], levels: { lantern: 0, blade: 0, shelves: 0 }, tonics: 1,
		isDebtPaid: false, seed, requests: writeRequests(createRandom(seed)),
	};
}

/** The same day always gives the same ruin, so closing the game does not change it. */
export const dayRandom = ({ seed, day }: Ledger, salt: number): Random => createRandom(seed + day * 7919 + salt * 104729);

export const gearFor = ({ levels, tonics }: Ledger): RunGear => ({ fullOil: valueOf(levels, 'lantern'), power: valueOf(levels, 'blade'), tonics });

// --- Morning ----------------------------------------------------------------------

export function buyUpgrade(ledger: Ledger, id: UpgradeId): boolean {
	const level = nextLevel(ledger.levels, id);
	if (!level || !pay(ledger, level.price)) return false;
	ledger.levels[id] += 1;
	return true;
}

export function buyTonic(ledger: Ledger): boolean {
	if (ledger.tonics >= MOST_TONICS || !pay(ledger, TONIC_PRICE)) return false;
	ledger.tonics += 1;
	return true;
}

export function payDebt(ledger: Ledger): boolean {
	if (ledger.isDebtPaid || !pay(ledger, DEBT)) return false;
	ledger.isDebtPaid = true;
	return true;
}

function pay(ledger: Ledger, price: number): boolean {
	if (ledger.gold < price) return false;
	ledger.gold -= price;
	return true;
}

// --- Night ------------------------------------------------------------------------

export function openShop(ledger: Ledger, bag: ItemId[], tonicsLeft: number) {
	ledger.stock.push(...bag);
	ledger.tonics = tonicsLeft;
	ledger.night = { sold: [], turn: 0 };
}

export function sell(ledger: Ledger, item: ItemId, price: number) {
	ledger.stock.splice(ledger.stock.indexOf(item), 1);
	ledger.gold += price;
	ledger.night!.sold.push({ item, price });
}

/** The next customer comes in. Returns false when that was the last one. */
export function nextCustomer(ledger: Ledger): boolean {
	ledger.night!.turn += 1;
	return ledger.night!.turn < ledger.requests.length;
}

export function closeShop(ledger: Ledger) {
	const { sold } = ledger.night!;
	const room = valueOf(ledger.levels, 'shelves');
	const byValue = [...ledger.stock].sort((a, b) => itemOf(b).value - itemOf(a).value);
	const ragman = byValue.slice(room).reduce((sum, item) => sum + Math.round(itemOf(item).value * RAGMAN_PAYS), 0);
	ledger.stock = byValue.slice(0, room);
	ledger.gold += ragman;
	ledger.lastNight = { sold: sold.length, earned: sold.reduce((sum, { price }) => sum + price, 0), ragman };
	ledger.night = undefined;
	ledger.day += 1;
	ledger.requests = writeRequests(dayRandom(ledger, 1));
}
