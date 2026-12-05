/** Types shared by the game screen and its parts. */
import type { Earning } from '../app/shop.ts';
import type { Side } from '../core/game.ts';
import type { CharmId } from '../core/rules.ts';

export interface FinishInfo {
	won: boolean;
	earned: Earning[];
	total: number;
	coins: number;
	newBest: boolean;
}

/** A charm on its way from a sunk boat to its owner's tray. */
export interface Flight {
	id: number;
	side: Side;
	charm: CharmId;
	from: { x: number; y: number };
	to: { x: number; y: number };
	delay: number;
}
