/** Shows rulebook blocks. Card suits are drawn, so no device turns them into emoji. */
import type { ReactNode } from 'react';
import type { Suit } from '../core/deck.ts';
import type { Block } from '../core/rulebook.ts';
import { spans } from '../core/rulebook.ts';
import { SuitMark } from './art.tsx';

const SUIT_OF: Record<string, Suit> = { '♥': 'H', '♦': 'D', '♣': 'C', '♠': 'S' };
const SUIT_WORD: Record<Suit, string> = { H: 'Hearts', D: 'Diamonds', C: 'Clubs', S: 'Spades' };

function withSuits(text: string): ReactNode[] {
	return text.split(/([♥♦♣♠])/).map((part, i) => {
		const suit = SUIT_OF[part];
		if (!suit) return part;
		// The name is read aloud; the mark is only for the eye.
		return (
			<span key={i} className="in-suit">
				<SuitMark suit={suit} />
				<span className="said">{SUIT_WORD[suit]} </span>
			</span>
		);
	});
}

export function Line({ text }: { text: string }) {
	return (
		<>
			{spans(text).map((span, i) => {
				const words = withSuits(span.text);
				if (span.bold) return <strong key={i}>{words}</strong>;
				if (span.italic) return <em key={i}>{words}</em>;
				return <span key={i}>{words}</span>;
			})}
		</>
	);
}

function Table({ head, rows }: { head: string[]; rows: string[][] }) {
	return (
		<table>
			<thead>
				<tr>
					{head.map((h, i) => (
						<th key={i} scope="col">
							<Line text={h} />
						</th>
					))}
				</tr>
			</thead>
			<tbody>
				{rows.map((row, i) => (
					<tr key={i}>
						{row.map((cell, j) => (
							// The column's name travels with the cell, for the stacked look on a narrow screen.
							<td key={j} data-label={j ? head[j] : ''}>
								<Line text={cell} />
							</td>
						))}
					</tr>
				))}
			</tbody>
		</table>
	);
}

function One({ block }: { block: Block }) {
	switch (block.kind) {
		case 'heading': {
			const Tag = `h${Math.min(6, Math.max(2, block.level))}` as 'h2';
			return (
				<Tag>
					<Line text={block.text} />
				</Tag>
			);
		}
		case 'para':
			return (
				<p>
					{block.lines.map((line, i) => (
						<span key={i}>
							{/* A line that starts in bold is a new line, such as the suit lists. */}
							{i > 0 && (line.startsWith('**') ? <br /> : ' ')}
							<Line text={line} />
						</span>
					))}
				</p>
			);
		case 'quote':
			return (
				<blockquote>
					<Line text={block.text} />
				</blockquote>
			);
		case 'list': {
			const Tag = block.ordered ? 'ol' : 'ul';
			return (
				<Tag>
					{block.items.map((item, i) => (
						<li key={i}>
							<Line text={item} />
						</li>
					))}
				</Tag>
			);
		}
		case 'table':
			return <Table head={block.head} rows={block.rows} />;
		case 'code':
			return <pre>{block.text}</pre>;
		case 'rule':
			return <hr />;
	}
}

export function Markdown({ blocks }: { blocks: Block[] }) {
	return (
		<>
			{blocks.map((block, i) => (
				<One key={i} block={block} />
			))}
		</>
	);
}
