/** Shared parts: the page frame, sheets, playing cards, flipping and doodles. */
import type { CSSProperties, ReactNode } from 'react';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { Card, Suit } from '../core/deck.ts';
import { RANKS, SUITS, SUIT_NAME, cardName, draw, isRed, rankLabel } from '../core/deck.ts';
import { useApp } from './app-context.ts';
import { SuitMark } from './art.tsx';

/** `wide` pages spread their cards into columns when there is room. */
export function Page({ title, wide, footer, children }: { title: string; wide?: boolean; footer?: ReactNode; children: ReactNode }) {
	const app = useApp();
	return (
		<main className={wide ? 'page wide' : 'page'}>
			<header className="top">
				<button type="button" className="btn small" onClick={app.back}>
					← Back
				</button>
				<h1>{title}</h1>
			</header>
			<div className="body">{children}</div>
			{footer && <footer className="foot">{footer}</footer>}
		</main>
	);
}

export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
	const { addSheet } = useApp();
	const ref = useRef<HTMLDialogElement>(null);
	const close = useRef(onClose);
	close.current = onClose;
	useEffect(() => {
		const dialog = ref.current!;
		if (!dialog.open) {
			dialog.showModal();
			// Focus the sheet itself, so no button wears a focus ring until a key asks for one.
			dialog.focus();
		}
		return addSheet(() => close.current());
	}, [addSheet]);
	return (
		<dialog
			ref={ref}
			className="sheet"
			tabIndex={-1}
			aria-label={title}
			onCancel={(e) => {
				e.preventDefault();
				onClose();
			}}
			onClick={(e) => e.target === ref.current && onClose()}
		>
			<div className="sheet-in">
				<header className="sheet-top">
					<h2>{title}</h2>
					<button type="button" className="btn small" onClick={onClose}>
						Close
					</button>
				</header>
				{children}
			</div>
		</dialog>
	);
}

export function Confirm({ title, text, yes, onYes, onClose }: { title: string; text: string; yes: string; onYes: () => void; onClose: () => void }) {
	return (
		<Sheet title={title} onClose={onClose}>
			<p>{text}</p>
			<div className="row">
				<button
					type="button"
					className="btn danger"
					onClick={() => {
						onClose();
						onYes();
					}}
				>
					{yes}
				</button>
				<button type="button" className="btn" onClick={onClose}>
					Keep it
				</button>
			</div>
		</Sheet>
	);
}

/* ---------------------------------------------------------------- cards */

/** The cards that were flipped a moment ago. When one shows up, it is tossed onto the table. */
const dealt = new Map<string, number>();
const FRESH_MS = 600;
const keyOf = (card: Card) => card.suit + card.rank;
const markDealt = (card: Card) => void dealt.set(keyOf(card), performance.now());
const isFresh = (card: Card) => performance.now() - (dealt.get(keyOf(card)) ?? -Infinity) < FRESH_MS;

export function PlayingCard({ card, small }: { card: Card; small?: boolean }) {
	// A new card is a new element, so its toss plays from the start.
	return <CardFace key={card.suit + card.rank} card={card} small={small} />;
}

function CardFace({ card, small }: { card: Card; small?: boolean }) {
	// Decided once: a card that is only shown again (a saved session, the Menu) lies still.
	const [toss] = useState(() => isFresh(card));
	return (
		<div className={`pcard ${isRed(card) ? 'red' : 'black'}${small ? ' small' : ''}${toss ? ' toss' : ''}`} role="img" aria-label={cardName(card)}>
			<span className="corner">
				{rankLabel(card)}
				<SuitMark suit={card.suit} />
			</span>
			<SuitMark suit={card.suit} />
			{toss && (
				<>
					<span className="burst" aria-hidden="true">
						{Array.from({ length: 8 }, (_, i) => (
							<i key={i} style={{ '--turn': `${i * 45}deg` } as CSSProperties} />
						))}
					</span>
					<span className="pcard-back" aria-hidden="true" />
				</>
			)}
		</div>
	);
}

/** How long a card that only gives words stays in view. */
const REVEAL_MS = 1600;

const COOLDOWN_MS = 450;

/** False for a moment after a button appears, so the second tap of a double tap does nothing. */
function useSettled() {
	const shown = useRef(performance.now());
	return () => performance.now() - shown.current > COOLDOWN_MS;
}

/** The button that moves on. It often appears right under the finger that just flipped a card. */
export function Next({ onClick, className = 'btn primary big', children }: { onClick: () => void; className?: string; children: ReactNode }) {
	const settled = useSettled();
	return (
		<button type="button" className={className} onClick={() => settled() && onClick()}>
			{children}
		</button>
	);
}

/** Takes the top card of the restaurant's deck, even when several are taken in one go. */
function useDraw() {
	const { update } = useApp();
	return () => {
		let card!: Card;
		update((d) => {
			const next = draw(d.deck);
			card = next.card;
			return { ...d, deck: next.deck };
		});
		return card;
	};
}

/**
 * A card the helper flips by itself, to spark an idea before anyone has to ask. With the
 * crew's own deck it uses a card of its own, so their deck is left alone.
 */
export function useSpark() {
	const { data } = useApp();
	const take = useDraw();
	return () => {
		const card = data.settings.ownDeck ? draw([]).card : take();
		markDealt(card);
		return card;
	};
}

/** A short wait before a card that flips by itself, so each one is seen to land. */
const AUTO_MS = 350;

/**
 * Flips a card for a place that waits for one. `slot` names that place, and is null when
 * nothing waits. A crew with its own deck flips for itself, so nothing happens here.
 */
export function useAutoFlip(slot: string | null, onCard: (card: Card) => void, delay = AUTO_MS) {
	const { data } = useApp();
	const spark = useSpark();
	const latest = useRef({ spark, onCard });
	latest.current = { spark, onCard };
	const own = data.settings.ownDeck;
	useEffect(() => {
		if (slot === null || own) return;
		const t = setTimeout(() => latest.current.onCard(latest.current.spark()), delay);
		return () => clearTimeout(t);
	}, [slot, own, delay]);
}

/**
 * Gets one card: from the shuffled deck, or from the crew's own deck by asking which card
 * they flipped. With `reveal`, the card shows for a moment, for flips that only give words.
 */
export function Flipper({ label = 'Flip a card', describe, reveal, onCard, className = 'btn primary' }: { label?: string; describe?: string; reveal?: boolean; onCard: (card: Card) => void; className?: string }) {
	const { data } = useApp();
	const next = useDraw();
	const [picking, setPicking] = useState(false);
	// A short rest after a flip, so a double tap never burns a second card.
	const [resting, setResting] = useState(false);
	useEffect(() => {
		if (!resting) return;
		const t = setTimeout(() => setResting(false), COOLDOWN_MS);
		return () => clearTimeout(t);
	}, [resting]);

	const settled = useSettled();
	const button = useRef<HTMLButtonElement>(null);
	const [shown, setShown] = useState<{ card: Card; n: number; into: Element } | null>(null);
	useEffect(() => {
		if (!shown) return;
		const t = setTimeout(() => setShown(null), REVEAL_MS);
		return () => clearTimeout(t);
	}, [shown]);

	const take = (card: Card) => {
		setResting(true);
		markDealt(card);
		onCard(card);
		// Inside a sheet the card must be part of the sheet, or the sheet would cover it.
		const into = button.current?.closest('dialog, .app');
		if (reveal && into) setShown((s) => ({ card, n: (s?.n ?? 0) + 1, into }));
	};

	const flip = () => {
		if (resting || !settled()) return;
		if (data.settings.ownDeck) return setPicking(true);
		take(next());
	};

	return (
		<>
			<button ref={button} type="button" className={className} aria-label={describe} onClick={flip}>
				{data.settings.ownDeck ? `${label} (yours)` : label}
			</button>
			{picking && (
				<CardPicker
					onClose={() => setPicking(false)}
					onPick={(card) => {
						setPicking(false);
						take(card);
					}}
				/>
			)}
			{shown &&
				createPortal(
					<div className="reveal" key={shown.n}>
						<PlayingCard card={shown.card} />
					</div>,
					shown.into,
				)}
		</>
	);
}

function CardPicker({ onPick, onClose }: { onPick: (card: Card) => void; onClose: () => void }) {
	const [suit, setSuit] = useState<Suit | null>(null);
	return (
		<Sheet title="Which card did you flip?" onClose={onClose}>
			<div className="suits" role="group" aria-label="Suit">
				{SUITS.map((s) => (
					<button type="button" key={s} className="btn" aria-pressed={suit === s} aria-label={SUIT_NAME[s]} onClick={() => setSuit(s)}>
						<SuitMark suit={s} />
					</button>
				))}
			</div>
			{suit ? (
				<div className="ranks" role="group" aria-label="Rank">
					{RANKS.map((r, rank) => (
						<button type="button" key={r} className="btn" onClick={() => onPick({ suit, rank })}>
							{r}
						</button>
					))}
				</div>
			) : (
				<p className="hint">Pick the suit first.</p>
			)}
		</Sheet>
	);
}

/* ---------------------------------------------------------------- doodles */

/** Tally marks in fives. The first `used` marks are rubbed out. */
export function Tally({ total, used }: { total: number; used: number }) {
	const groups = Array.from({ length: Math.ceil(total / 5) }, (_, g) => Math.min(5, total - g * 5));
	return (
		<div className="tally" role="img" aria-label={`${total - used} of ${total} flips left`}>
			{groups.map((count, g) => (
				<svg key={g} viewBox="0 0 60 44">
					{Array.from({ length: count }, (_, i) => (
						<path key={i} className={g * 5 + i < used ? 'used' : ''} d={i < 4 ? `M${10 + i * 12} 6q${i % 2 ? 3 : -2} 16 ${i % 2 ? -1 : 1} 32` : 'M3 32Q28 24 55 10'} />
					))}
				</svg>
			))}
		</div>
	);
}
