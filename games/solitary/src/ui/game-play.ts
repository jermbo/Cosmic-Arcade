import type { Move } from '../core/types.ts';
import type { Session } from '../game/session.ts';
import type { Board } from './board.ts';
import type { CardRef } from './card-ref.ts';

/** Methods GameView exposes to pointer and keyboard handlers. */
export interface GamePlaySurface {
	readonly session: Session;
	readonly board: Board;
	flushAutoMoves(): void;
	tryMove(move: Move): boolean;
	hold(card: CardRef): void;
	cancelHold(): void;
	sendHome(card: CardRef): boolean;
	dropOn(pile: string): boolean;
	drawFromStock(): void;
	/** Hidden cheat: a lone card under the stock. */
	tuck(card: CardRef): boolean;
	/** Hidden cheats on a long press: Wild on a card, Reshuffle on the stock. */
	longPress(card: CardRef | null, pile: string | null): boolean;
	canLongPress(card: CardRef | null, pile: string | null): boolean;
	clearHint(): void;
	say(text: string): void;
	topCardIndex(pile: string): number;
}