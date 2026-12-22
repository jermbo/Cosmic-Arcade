import { sfx, unlockAudio } from '../audio/sfx.ts';
import type { CardRef } from './card-ref.ts';
import type { GamePlaySurface } from './game-play.ts';
import { rectOverlap } from './rect.ts';

/**
 * How long a press must rest to count as a long press (the hidden cheats). It acts on release, so a
 * player who rests a finger and then drags never sets a cheat off.
 */
const LONG_PRESS_MS = 520;
/** A finger that slides further than this is not a long press. */
const LONG_PRESS_SLOP = 10;

interface PointerPress {
	pointerId: number;
	startX: number;
	startY: number;
	cardRef: CardRef | null;
	cardIds: number[];
	dragging: boolean;
	pile: string | null;
	lastTime: number;
	/** When the press began. */
	startTime: number;
	/** The finger slid too far to be a long press. */
	slid: boolean;
}

/** Drag and tap-to-place on the card table. */
export class GamePointer {
	private press: PointerPress | null = null;
	private play: GamePlaySurface;
	/**
	 * A phone can send pointer moves faster than the screen draws. Only the last point counts, so
	 * moves are kept here and handled once a frame.
	 */
	private lastMove: { x: number; y: number } | null = null;
	private moveFrame = 0;

	constructor(play: GamePlaySurface) {
		this.play = play;
	}

	bind(boardRoot: HTMLElement) {
		boardRoot.addEventListener('pointerdown', (e) => this.onDown(e));
		boardRoot.addEventListener('pointermove', (e) => this.queueMove(e), { passive: true });
		boardRoot.addEventListener('pointerup', (e) => this.end(e, false));
		boardRoot.addEventListener('pointercancel', (e) => this.end(e, true));
		boardRoot.addEventListener('contextmenu', (e) => e.preventDefault());
	}

	private onDown(e: PointerEvent) {
		const { session, board } = this.play;
		if (!session || session.won || e.button > 0) return;
		unlockAudio();
		board.showRing = false;
		board.updateHighlights();
		const cardId = board.cardAt(e.target as Element);
		const cardRef = cardId === null ? null : board.locate(cardId);
		const tablePoint = board.toTable(e.clientX, e.clientY);
		const pile = cardRef?.pile ?? board.pileAt(tablePoint.x, tablePoint.y);
		let cardIds: number[] = [];
		if (cardRef && session.rules.canPick(session.state, cardRef.pile, cardRef.index)) {
			cardIds = session.state.piles[cardRef.pile].slice(cardRef.index).map((c) => c.id);
		}
		this.lastMove = null; // a move left over from the last press is not this one's
		this.press = {
			pointerId: e.pointerId,
			startX: e.clientX,
			startY: e.clientY,
			cardRef,
			cardIds,
			dragging: false,
			pile,
			lastTime: performance.now(),
			startTime: performance.now(),
			slid: false,
		};
		if (cardIds.length) (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
		e.preventDefault();
	}

	/** A still press held long enough: Wild on a card, Reshuffle on the stock. */
	private longPress(press: PointerPress): boolean {
		if (press.slid || performance.now() - press.startTime < LONG_PRESS_MS) return false;
		this.play.flushAutoMoves();
		const card = press.cardIds.length ? this.play.board.locate(press.cardIds[0]) : press.cardRef;
		if (!this.play.canLongPress(card, press.pile) || !this.play.longPress(card, press.pile)) return false;
		navigator.vibrate?.(15);
		return true;
	}

	private queueMove(e: PointerEvent) {
		const press = this.press;
		if (!press || press.pointerId !== e.pointerId) return;
		if (!press.slid && Math.hypot(e.clientX - press.startX, e.clientY - press.startY) > LONG_PRESS_SLOP) {
			press.slid = true;
		}
		if (!press.cardIds.length) return;
		this.lastMove = { x: e.clientX, y: e.clientY };
		this.moveFrame ||= requestAnimationFrame(() => this.applyMove());
	}

	/** Handles a move still waiting for its frame now, so a quick flick still counts as a drag. */
	private flushMove() {
		if (!this.moveFrame) return;
		cancelAnimationFrame(this.moveFrame);
		this.applyMove();
	}

	private applyMove() {
		this.moveFrame = 0;
		const press = this.press;
		const point = this.lastMove;
		const { session, board } = this.play;
		this.lastMove = null;
		if (!press || !point || !press.cardIds.length) return;
		const dx = point.x - press.startX;
		const dy = point.y - press.startY;
		if (!press.dragging) {
			if (Math.hypot(dx, dy) < 7) return;
			press.dragging = true;
			this.play.flushAutoMoves();
			this.play.clearHint();
			if (!press.cardRef || !session.rules.canPick(session.state, press.cardRef.pile, press.cardRef.index)) {
				this.press = null;
				return;
			}
			board.held = press.cardRef;
			board.targets = new Set(session.rules.targets(session.state, press.cardRef.pile, press.cardRef.index));
			board.setDragging(press.cardIds, true);
			board.updateHighlights();
			sfx.pick();
		}
		const now = performance.now();
		board.dragTo(press.cardIds, dx, dy, (now - press.lastTime) / 1000);
		press.lastTime = now;
		const hover = this.dropTarget(press, dx, dy).bestPile;
		if (hover !== board.over) {
			board.over = hover;
			board.updateHighlights();
		}
	}

	private end(e: PointerEvent, cancelled: boolean) {
		if (!this.press || this.press.pointerId !== e.pointerId) return;
		this.flushMove();
		const press = this.press;
		this.press = null;
		if (!press) return; // the last move found the card can no longer be picked
		if (press.dragging) {
			this.finishDrag(press, e, cancelled);
			return;
		}
		if (cancelled) return;
		if (!this.longPress(press)) this.tap(press);
	}

	private dropTarget(press: PointerPress, dx: number, dy: number): { bestPile: string | null; missed: boolean } {
		const lead = this.play.board.placedRect(press.cardIds[0]);
		const rect = { ...lead, x: lead.x + dx, y: lead.y + dy };
		let bestPile: string | null = null;
		let bestArea = 0;
		let missed = false;
		for (const pile of this.play.session.rules.pileIds) {
			if (pile === press.cardRef!.pile) continue;
			const area = rectOverlap(rect, this.play.board.catchRect(pile));
			if (area <= 0) continue;
			if (this.play.board.targets.has(pile)) {
				if (area > bestArea) {
					bestArea = area;
					bestPile = pile;
				}
			} else missed = true;
		}
		return { bestPile, missed };
	}

	private finishDrag(press: PointerPress, e: PointerEvent, cancelled: boolean) {
		const { board } = this.play;
		const { bestPile, missed } = this.dropTarget(press, e.clientX - press.startX, e.clientY - press.startY);
		board.setDragging(press.cardIds, false);
		const from = press.cardRef!;
		board.held = null;
		board.over = null;
		board.targets.clear();
		if (!cancelled && bestPile && this.play.tryMove({ from: from.pile, index: from.index, to: bestPile })) return;
		// The hidden Tuck: a lone card let go over the stock. The stock never lights up as a target.
		if (!cancelled && !bestPile && this.overStock(press, e) && this.play.tuck(from)) return;
		if (!cancelled && missed) sfx.nope();
		board.animateLayout();
	}

	private overStock(press: PointerPress, e: PointerEvent): boolean {
		const { board, session } = this.play;
		if (!session.state.piles.stock) return false;
		const lead = board.placedRect(press.cardIds[0]);
		const rect = { ...lead, x: lead.x + e.clientX - press.startX, y: lead.y + e.clientY - press.startY };
		return rectOverlap(rect, board.catchRect('stock')) > 0;
	}

	private tap(press: PointerPress) {
		const { session, board } = this.play;
		this.play.flushAutoMoves();
		const state = session.state;
		const rules = session.rules;
		const cardRef = press.cardRef && press.cardIds.length ? board.locate(press.cardIds[0]) : press.cardRef;
		const pile = cardRef?.pile ?? press.pile;
		const held = board.held;
		if (!pile) {
			this.play.cancelHold();
			return;
		}
		const pickable = cardRef ? rules.canPick(state, cardRef.pile, cardRef.index) : false;
		if (held) {
			if (pile === held.pile) {
				if (cardRef && cardRef.index === held.index) {
					if (!this.play.sendHome(held)) this.play.cancelHold();
				} else if (cardRef && pickable) this.play.hold(cardRef);
				else this.play.cancelHold();
				return;
			}
			if (rules.kind(pile) === 'stock' && this.play.tuck(held)) return;
			const move = { from: held.pile, index: held.index, to: pile };
			if (session.canMove(move)) {
				this.play.tryMove(move);
				return;
			}
			if (cardRef && pickable && rules.kind(pile) !== 'foundation') {
				this.play.hold(cardRef);
				return;
			}
			sfx.nope();
			board.shake(pile);
			this.play.cancelHold();
			return;
		}
		if (rules.kind(pile) === 'stock') {
			this.play.drawFromStock();
			return;
		}
		if (cardRef && pickable) this.play.hold(cardRef);
	}
}