/** The parts of the printed book: a sheet of paper, card tables and drawings. */
import type { CSSProperties, ReactNode } from 'react';
import type { Suit } from '../core/deck.ts';
import { RANKS, SUITS } from '../core/deck.ts';
import type { Block } from '../core/rulebook.ts';
import type { TableId } from '../core/tables.ts';
import { TABLES } from '../core/tables.ts';
import { WORLDS } from '../data/worlds.ts';
import { Diner, SuitMark } from '../ui/art.tsx';
import { Line, Markdown } from '../ui/Markdown.tsx';

/** The color of each part of the book. */
export const PARTS = {
	start: { name: 'Start here', color: '#bd3d0b' },
	world: { name: 'The world', color: '#bd3d0b' },
	crew: { name: 'The crew', color: '#1f5fae' },
	job: { name: 'The job', color: '#7a3fae' },
	explore: { name: 'Explore', color: '#2a734d' },
	cook: { name: 'Cook', color: '#a85a00' },
	present: { name: 'Present', color: '#a82c61' },
	extras: { name: 'Extras', color: '#4e475c' },
	cut: { name: 'Cut out', color: '#2b2733' },
} as const;

export type PartId = keyof typeof PARTS;

export function Sheet({ part, title, number, kicker, className, children }: { part: PartId; title?: string; number?: number; kicker?: string; className?: string; children: ReactNode }) {
	const { name, color } = PARTS[part];
	return (
		<section className={`sheet${className ? ` ${className}` : ''}`} style={{ '--part': color } as CSSProperties} aria-label={title ?? name}>
			<div className="paper">
				{title && (
					<header className="head">
						<span className="tab">{name}</span>
						{kicker && <p className="kicker">{kicker}</p>}
						<h2>{title}</h2>
					</header>
				)}
				<div className="content">{children}</div>
				{number !== undefined && (
					<footer className="folio">
						<span>Today's Specials</span>
						<b>{number}</b>
					</footer>
				)}
			</div>
		</section>
	);
}

export const Prose = ({ blocks, className }: { blocks: Block[]; className?: string }) => (
	<div className={`prose${className ? ` ${className}` : ''}`}>
		<Markdown blocks={blocks.filter((b) => b.kind !== 'rule' && b.kind !== 'table')} />
	</div>
);

export const Rank = ({ children }: { children: ReactNode }) => <span className="rank">{children}</span>;

/** A card table as a ruled list, with the rank on a tiny card. */
export function CardTable({ id, title, labels, className }: { id: TableId; title?: string; labels?: string[]; className?: string }) {
	const { head, rows, italic = [] } = TABLES[id];
	const names = labels ?? head;
	return (
		<table className={`tbl${className ? ` ${className}` : ''}`}>
			{title && <caption>{title}</caption>}
			<thead>
				<tr>
					{names.map((h, i) => (
						<th key={i} scope="col">
							<Line text={h} />
						</th>
					))}
				</tr>
			</thead>
			<tbody>
				{rows.map((row) => (
					<tr key={row[0]}>
						<th scope="row">
							<Rank>{row[0]}</Rank>
						</th>
						{row.slice(1).map((cell, i) => (
							<td key={i} className={italic.includes(i + 1) ? 'aside' : undefined}>
								{cell}
							</td>
						))}
					</tr>
				))}
			</tbody>
		</table>
	);
}

/** Exploration cards, one block for each rank: the scene, both ways to meet it and its question. */
export function Encounters({ id, suits, from, to }: { id: 'exploreRed' | 'exploreBlack'; suits: [Suit, Suit]; from: number; to: number }) {
	return (
		<ol className="meets">
			{TABLES[id].rows.slice(from, to).map(([rank, scene, first, second, ask]) => (
				<li key={rank}>
					<Rank>{rank}</Rank>
					<p className="scene-text">{scene}</p>
					{[first, second].map((text, i) => (
						<p key={i} className="way">
							<SuitMark suit={suits[i]} />
							<span>{text}</span>
						</p>
					))}
					<p className="question">{ask}</p>
				</li>
			))}
		</ol>
	);
}

/** Names: one column for each suit. */
export function Names({ id, title }: { id: TableId; title: string }) {
	return (
		<table className="tbl names">
			<caption>{title}</caption>
			<thead>
				<tr>
					<th scope="col">Rank</th>
					{SUITS.map((s) => (
						<th key={s} scope="col">
							<SuitMark suit={s} />
						</th>
					))}
				</tr>
			</thead>
			<tbody>
				{TABLES[id].rows.map(([rank, ...cells]) => (
					<tr key={rank}>
						<th scope="row">
							<Rank>{rank}</Rank>
						</th>
						{cells.map((c) => (
							<td key={c}>{c}</td>
						))}
					</tr>
				))}
			</tbody>
		</table>
	);
}

/** The diner in one of the thirteen places. */
export function Scene({ rank, sign = '', className }: { rank: number; sign?: string; className?: string }) {
	return (
		<div className={`vista${className ? ` ${className}` : ''}`}>
			<svg viewBox="0 0 400 300" aria-hidden="true">
				{WORLDS[rank].map((d) => (
					<path key={d} d={d} />
				))}
			</svg>
			<Diner sign={sign} />
		</div>
	);
}

/** A playing card lying on the page. */
export function Loose({ suit, rank, style }: { suit: Suit; rank: number; style: CSSProperties }) {
	return (
		<span className={`loose ${suit === 'H' || suit === 'D' ? 'red' : 'black'}`} style={style} aria-hidden="true">
			<b>{RANKS[rank]}</b>
			<SuitMark suit={suit} />
		</span>
	);
}

const ICONS = {
	job: 'M8 14h48v36H8ZM8 24h48M15 33h26M15 41h34M24 10h16v8H24Z',
	explore: 'M26 10a18 18 0 1 0 .1 0M39 41l18 17M26 19v18M17 28h18',
	cook: 'M32 16a22 22 0 1 0 .1 0M32 26v13l9 6M25 6h14M32 6v10M50 16l5-5',
	present: 'M8 46q2-28 24-28t24 28ZM4 46h56v6H4ZM32 18v-6M28 10h8M16 36q4-10 12-12',
	deck: 'M14 18h28v38H14ZM20 12h30v38M28 30q6-8 8 0 2-8 8 0-4 8-8 12-4-4-8-12',
	pencil: 'M10 54l4-14 30-30 10 10-30 30ZM14 40l10 10M38 16l10 10',
	bubble: 'M10 14h44v28H30l-14 12 2-12h-8ZM22 28h.5M32 28h.5M42 28h.5',
};

export function Icon({ name }: { name: keyof typeof ICONS }) {
	return (
		<svg className="icon" viewBox="0 0 64 64" aria-hidden="true">
			<path d={ICONS[name]} />
		</svg>
	);
}

/** Lines to write on. */
export const Blank = ({ label, tall }: { label: string; tall?: boolean }) => (
	<p className={`blank${tall ? ' tall' : ''}`}>
		<span>{label}</span>
	</p>
);
