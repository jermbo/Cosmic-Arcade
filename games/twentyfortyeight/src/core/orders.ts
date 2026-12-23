/** Orders mode: people ask for a tile, and you can send it off the board. */
import type { Dice } from './rng.ts';
import { ORDERS } from './tuning.ts';
import type { Game, Order, Tile } from './types.ts';

/** Fills the empty order slots. Two open orders never ask for the same tile. */
export function fillOrders(open: Order[], filled: number, dice: Dice, nextId: number): { open: Order[]; nextId: number } {
	const out = [...open];
	const { values } = ORDERS.ladder.find((step) => filled < step.upTo)!;
	while (out.length < ORDERS.open) {
		const choices = values.filter((v) => !out.some((o) => o.value === v));
		const value = dice.pick(choices);
		out.push({ id: nextId++, value, coins: ORDERS.coins[value] });
	}
	return { open: out, nextId };
}

/** The open order that this tile fills, if any. */
export const orderFor = (game: Game, tile: Tile) => (tile.wild ? undefined : game.orders?.open.find((o) => o.value === tile.value));

/** A tile on the board that fills this order, if any. */
export const tileForOrder = (game: Game, order: Order) => game.boards.flatMap((b) => b.tiles).find((t) => !t.wild && t.value === order.value);
