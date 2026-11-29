/** Small shared parts: icons, the Coin chip and the rival's face. Colors come from the theme. */
import type { Level } from '../core/game.ts';

/** Rounded line icons. */
const ICONS: Record<string, string> = {
	gear: 'M 12 8.5 C 14 8.5 15.5 10 15.5 12 C 15.5 14 14 15.5 12 15.5 C 10 15.5 8.5 14 8.5 12 C 8.5 10 10 8.5 12 8.5 M 12 3 L 12 5.5 M 12 18.5 L 12 21 M 3 12 L 5.5 12 M 18.5 12 L 21 12 M 5.6 5.6 L 7.4 7.4 M 16.6 16.6 L 18.4 18.4 M 5.6 18.4 L 7.4 16.6 M 16.6 7.4 L 18.4 5.6',
	back: 'M 14 5 L 7 12 L 14 19',
	close: 'M 6 6 L 18 18 M 18 6 L 6 18',
	play: 'M 8 5 L 18 12 L 8 19 Z',
	reset: 'M 18.5 9 C 17 6 14.5 4.5 11.5 4.5 C 7.5 4.5 4.5 7.8 4.5 12 C 4.5 16.2 7.8 19.5 12 19.5 C 15.5 19.5 18.4 17.2 19.2 14 M 19 4 L 18.8 9.2 L 13.8 8.8',
	book: 'M 4 5.5 C 7 4.5 10 5 12 6.5 C 14 5 17 4.5 20 5.5 L 20 19 C 17 18 14 18.5 12 20 C 10 18.5 7 18 4 19 Z M 12 6.5 L 12 20',
	home: 'M 4 11 L 12 4.5 L 20 11 M 6.5 9.5 L 6.5 19.5 L 17.5 19.5 L 17.5 9.5 M 10 19.5 L 10 14 L 14 14 L 14 19.5',
	shop: 'M 4.5 9 L 6 4.5 L 18 4.5 L 19.5 9 C 19.5 10.5 18 11.5 16.5 11.5 C 15 11.5 14 10.5 14 9 C 14 10.5 13 11.5 12 11.5 C 11 11.5 10 10.5 10 9 C 10 10.5 9 11.5 7.5 11.5 C 6 11.5 4.5 10.5 4.5 9 Z M 6 11.5 L 6 19.5 L 18 19.5 L 18 11.5 M 10 19.5 L 10 15 L 14 15 L 14 19.5',
	check: 'M 5 12.5 L 10 17.5 L 19 7',
	turn: 'M 19 12 C 19 15.9 15.9 19 12 19 C 8.1 19 5 15.9 5 12 C 5 8.1 8.1 5 12 5 L 15.5 5 M 13 2 L 16 5 L 13 8',
	download: 'M 12 4 L 12 15 M 7.5 10.5 L 12 15 L 16.5 10.5 M 5 19.5 L 19 19.5',
	shuffle: 'M 4 7 L 8 7 C 12 7 12 17 16 17 L 20 17 M 17.5 14.5 L 20 17 L 17.5 19.5 M 4 17 L 8 17 C 9.5 17 10.4 15.6 11 14 M 13 10 C 13.6 8.4 14.5 7 16 7 L 20 7 M 17.5 4.5 L 20 7 L 17.5 9.5',
	clear: 'M 5 7 L 19 7 M 9.5 7 L 9.5 5 L 14.5 5 L 14.5 7 M 7 7 L 8 19.5 L 16 19.5 L 17 7 M 10.5 10.5 L 10.5 16.5 M 13.5 10.5 L 13.5 16.5',
	flare: 'M 12 3.5 L 13.6 9.2 L 19.5 8 L 15 12 L 19.5 16 L 13.6 14.8 L 12 20.5 L 10.4 14.8 L 4.5 16 L 9 12 L 4.5 8 L 10.4 9.2 Z',
	spyglass: 'M 4 15.5 L 15 7.5 L 17.5 11 L 6.5 19 Z M 15 7.5 L 17 6 L 19.5 9.5 L 17.5 11 M 9 14.2 L 7.2 11.8 M 10.5 17 L 9.5 20.5 M 10.5 17 L 13 20',
	gull: 'M 3.5 11 C 6 8.5 9 8.5 12 12.5 C 15 8.5 18 8.5 20.5 11 M 12 12.5 L 12 14',
	anchor: 'M 12 7.5 L 12 20 M 9 10.5 L 15 10.5 M 5 14 C 5.5 17.5 8.5 20 12 20 C 15.5 20 18.5 17.5 19 14 M 12 3.5 C 13.1 3.5 14 4.4 14 5.5 C 14 6.6 13.1 7.5 12 7.5 C 10.9 7.5 10 6.6 10 5.5 C 10 4.4 10.9 3.5 12 3.5',
};

export function Icon({ name, size = 22 }: { name: keyof typeof ICONS | string; size?: number }) {
	return (
		<svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" className="icon">
			<path d={ICONS[name]} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
		</svg>
	);
}

/** A little gold coin with an anchor. */
export function CoinIcon({ size = 18 }: { size?: number }) {
	return (
		<svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" className="coin-icon">
			<circle cx="12" cy="12" r="8.6" className="coin-body" />
			<path d="M 12 8 L 12 16 M 10 10 L 14 10 M 8.6 13.4 C 9 15.2 10.4 16.2 12 16.2 C 13.6 16.2 15 15.2 15.4 13.4" className="coin-mark" />
		</svg>
	);
}

export function CoinChip({ coins, extra }: { coins: number; extra?: number }) {
	return (
		<span className="coin-chip" aria-label={`${coins} coins${extra ? `, ${extra} more this game` : ''}`}>
			<CoinIcon /> {coins}
			{!!extra && <span className="coin-extra">+{extra}</span>}
		</span>
	);
}

export type Mood = 'idle' | 'think' | 'happy' | 'sad';

/** The rival: a round captain in a cap. Each level wears its own color. */
export function RivalFace({ level, mood = 'idle', size = 44 }: { level: Level; mood?: Mood; size?: number }) {
	const sleepyEyes = level === 'easy' && mood !== 'happy';
	const eyes =
		sleepyEyes || mood === 'happy' ? (
			<>
				<path d="M 15 28 Q 18.5 31 22 28" className="rf-line" />
				<path d="M 30 28 Q 33.5 31 37 28" className="rf-line" />
			</>
		) : (
			<>
				<ellipse cx="18.5" cy="28" rx="2.6" ry={level === 'hard' ? 2.5 : 3.1} className="rf-eye" />
				<ellipse cx="33.5" cy="28" rx="2.6" ry={level === 'hard' ? 2.5 : 3.1} className="rf-eye" />
				<circle cx="19.4" cy="27" r="0.9" className="rf-glint" />
				<circle cx="34.4" cy="27" r="0.9" className="rf-glint" />
			</>
		);
	const mouth =
		mood === 'sad' ? (
			<path d="M 22 38 Q 26 35 30 38" className="rf-line" />
		) : mood === 'think' ? (
			<circle cx="26" cy="37" r="1.8" className="rf-eye" />
		) : level === 'hard' ? (
			<path d="M 22 36 Q 27 39 31 35" className="rf-line" />
		) : (
			<path d="M 22 35.5 Q 26 39.5 30 35.5" className="rf-line" />
		);
	return (
		<svg viewBox="0 0 52 50" width={size} height={(size * 50) / 52} aria-hidden="true" className={`rival-face lv-${level} mood-${mood}`}>
			<ellipse cx="26" cy="47" rx="16" ry="2.4" className="rf-shadow" />
			<path d="M 26 12 C 38.5 12 46 19 46 29.5 C 46 39 38 45 26 45 C 14 45 6 39 6 29.5 C 6 19 13.5 12 26 12 Z" className="rf-body" />
			<ellipse cx="13.5" cy="34" rx="3.6" ry="2.2" className="rf-cheek" />
			<ellipse cx="38.5" cy="34" rx="3.6" ry="2.2" className="rf-cheek" />
			{eyes}
			{level === 'hard' && (
				<>
					<path d="M 14.5 22.5 L 21.5 24" className="rf-line" />
					<path d="M 37.5 22.5 L 30.5 24" className="rf-line" />
				</>
			)}
			{mouth}
			{/* The cap: a crown, a band and a short peak. */}
			<path d="M 11 17 C 11 7 19 3.5 26 3.5 C 33 3.5 41 7 41 17 Z" className="rf-cap" />
			<path d="M 10 17 L 42 17 C 42 19.5 40 20.5 38 20.5 L 14 20.5 C 12 20.5 10 19.5 10 17 Z" className="rf-band" />
			<path d="M 15 20.5 C 19 23.5 33 23.5 37 20.5" className="rf-peak" />
			<circle cx="26" cy="11" r="2.8" className="rf-badge" />
			{level === 'easy' && mood !== 'happy' && (
				<text x="43" y="12" className="rf-z">
					z
				</text>
			)}
		</svg>
	);
}
