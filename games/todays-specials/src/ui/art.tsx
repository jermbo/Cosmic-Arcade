/** Drawings in code, shared by the app and the printed book. Their styles are in art.css. */
import type { Suit } from '../core/deck.ts';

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
