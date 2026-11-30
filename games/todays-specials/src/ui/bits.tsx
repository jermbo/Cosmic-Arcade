/** Shared parts: the page frame, sheets, playing cards, flipping and doodles. */
import type { CSSProperties, ReactNode } from 'react';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { Card, Suit } from '../core/deck.ts';
import { RANKS, SUITS, SUIT_NAME, cardName, draw, isRed, rankLabel } from '../core/deck.ts';
import { useApp } from './app-context.ts';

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

const SUIT_PATH: Record<Suit, string> = {
	H: 'M50 90C22 68 6 51 6 31 6 17 17 8 29 8c10 0 17 6 21 14 4-8 11-14 21-14 12 0 23 9 23 23 0 20-16 37-44 59Z',
	D: 'M50 3C62 22 74 36 89 50 74 64 62 78 50 97 38 78 26 64 11 50 26 36 38 22 50 3Z',
	S: 'M50 4c12 20 44 36 44 58 0 13-9 22-21 22-8 0-15-4-19-10 1 11 5 17 12 22H34c7-5 11-11 12-22-4 6-11 10-19 10C15 84 6 75 6 62 6 40 38 24 50 4Z',
	C: 'M50 5a21 21 0 0 1 16 34 21 21 0 1 1-11 37c1 9 5 15 11 20H34c6-5 10-11 11-20a21 21 0 1 1-11-37A21 21 0 0 1 50 5Z',
};

export function SuitMark({ suit }: { suit: Suit }) {
	return (
		<svg className={`suit ${suit === 'H' || suit === 'D' ? 'red' : 'black'}`} viewBox="0 0 100 100" aria-hidden="true">
			<path d={SUIT_PATH[suit]} />
		</svg>
	);
}

/** The card that was flipped a moment ago. When it shows up, it is tossed onto the table. */
let dealt: { card: Card; at: number } | null = null;
const FRESH_MS = 600;
const markDealt = (card: Card) => {
	dealt = { card, at: performance.now() };
};
const isFresh = (card: Card) => !!dealt && dealt.card.suit === card.suit && dealt.card.rank === card.rank && performance.now() - dealt.at < FRESH_MS;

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

/**
 * Gets one card: from the shuffled deck, or from the crew's own deck by asking which card
 * they flipped. With `reveal`, the card shows for a moment, for flips that only give words.
 */
export function Flipper({ label = 'Flip a card', describe, reveal, onCard, className = 'btn primary' }: { label?: string; describe?: string; reveal?: boolean; onCard: (card: Card) => void; className?: string }) {
	const { data, update } = useApp();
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
		const next = draw(data.deck);
		update((d) => ({ ...d, deck: next.deck }));
		take(next.card);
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

/** The traveling diner, in pencil, with its sign. */
export function Diner({ sign }: { sign: string }) {
	const text = sign.trim() || "Today's Specials";
	return (
		<svg className="diner" viewBox="0 0 320 250" role="img" aria-label={`A drawing of your traveling diner, ${text}`}>
			<g className="stars">
				<path d="M34 44v18M25 53h18M282 28v14M275 35h14M296 96v10M291 101h10M62 14v8M58 18h8" />
				<circle cx="292" cy="152" r="10" />
				<path d="M274 160q20 3 37-15" />
			</g>
			<g className="float">
				<path className="smoke" d="M270 72q-12-12 0-24t2-22M290 82q-10-10 0-20" />
				<path className="fill-lamp" d="M62 104q8-34 40-39 58-9 116 0 32 5 40 39Z" />
				<path className="fill-cream" d="M68 128l-2 82q94 9 188-1l-3-81Z" />
				{Array.from({ length: 7 }, (_, i) => (
					<path key={i} className={i % 2 ? 'fill-cream' : 'fill-red'} d={`M${56 + i * 30} 102h30v22q-15 17-30 0Z`} />
				))}
				<path className="fill-lamp" d="M86 148h64v37H86Z" />
				<path d="M118 148v37M86 167h64" />
				<path className="fill-red" d="M178 209v-57q19-8 40 0v57" />
				<circle cx="209" cy="181" r="3" />
				<path className="fill-cream sign" d="M70 68l-2-28q92-8 184 0l-2 28q-90-6-180 0Z" />
				<text x="160" y="59" textAnchor="middle" textLength={text.length > 16 ? 166 : undefined} lengthAdjust="spacingAndGlyphs">
					{text}
				</text>
			</g>
			<path className="speed" d="M14 152h30M6 176h40M18 200h24M40 232q60-8 116-2M180 236q50-8 106-4" />
		</svg>
	);
}
