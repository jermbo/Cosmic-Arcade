/**
 * Reads the rulebook pages in rules/. They are plain Markdown, and this reads only the parts
 * of Markdown they use: headings, paragraphs, lists, tables, quotes, code and dividers.
 */

export type Block =
	| { kind: 'heading'; level: number; text: string }
	/** The lines of one paragraph, as written. */
	| { kind: 'para'; lines: string[] }
	| { kind: 'quote'; text: string }
	| { kind: 'list'; ordered: boolean; items: string[] }
	| { kind: 'table'; head: string[]; rows: string[][] }
	| { kind: 'code'; text: string }
	| { kind: 'rule' };

export interface Chapter {
	/** The file name, with no extension. */
	id: string;
	title: string;
	summary: string;
	order: number;
	blocks: Block[];
}

const FRONT = /^---\n([\s\S]*?)\n---\n/;
const BULLET = /^(?:-|\d+\.)\s+/;
const cells = (line: string) =>
	line
		.trim()
		.slice(1, -1)
		.split('|')
		.map((c) => c.trim());

export function parseBlocks(source: string): Block[] {
	const lines = source.split('\n');
	const blocks: Block[] = [];
	let i = 0;
	/** Takes the lines from here for as long as they match. */
	const take = (match: (line: string) => boolean) => {
		const out: string[] = [];
		while (i < lines.length && match(lines[i])) out.push(lines[i++]);
		return out;
	};

	while (i < lines.length) {
		const line = lines[i];
		const heading = line.match(/^(#{1,6})\s+(.*)$/);
		if (!line.trim() || line.startsWith('<!--')) i++;
		else if (heading) {
			blocks.push({ kind: 'heading', level: heading[1].length, text: heading[2].trim() });
			i++;
		} else if (line.startsWith('```')) {
			i++;
			blocks.push({ kind: 'code', text: take((l) => !l.startsWith('```')).join('\n') });
			i++;
		} else if (/^---\s*$/.test(line)) {
			blocks.push({ kind: 'rule' });
			i++;
		} else if (line.startsWith('|')) {
			const [head, , ...rows] = take((l) => l.startsWith('|')).map(cells);
			blocks.push({ kind: 'table', head, rows });
		} else if (line.startsWith('>')) {
			blocks.push({ kind: 'quote', text: take((l) => l.startsWith('>')).map((l) => l.replace(/^>\s?/, '')).join(' ') });
		} else if (BULLET.test(line)) {
			const ordered = /^\d/.test(line);
			blocks.push({ kind: 'list', ordered, items: take((l) => BULLET.test(l)).map((l) => l.replace(BULLET, '')) });
		} else {
			blocks.push({ kind: 'para', lines: take((l) => !!l.trim() && !/^(#|\||>|```|<!--|---\s*$)/.test(l) && !BULLET.test(l)) });
		}
	}
	return blocks;
}

export function parseChapter(id: string, source: string): Chapter {
	const text = source.replace(/\r\n/g, '\n');
	const front = text.match(FRONT);
	if (!front) throw new Error(`${id} has no front matter.`);
	const field = (name: string) => front[1].match(new RegExp(`^${name}:\\s*"?(.*?)"?\\s*$`, 'm'))?.[1] ?? '';
	return { id, title: field('title'), summary: field('summary'), order: Number(field('order')), blocks: parseBlocks(text.slice(front[0].length)) };
}

export interface Span {
	text: string;
	bold?: boolean;
	italic?: boolean;
}

/** Splits a line into plain, **bold** and _italic_ parts. */
export function spans(text: string): Span[] {
	return text
		.split(/(\*\*[^*]+\*\*|_[^_]+_)/)
		.filter(Boolean)
		.map((part) => {
			if (part.startsWith('**') && part.endsWith('**') && part.length > 4) return { text: part.slice(2, -2), bold: true };
			if (part.startsWith('_') && part.endsWith('_') && part.length > 2) return { text: part.slice(1, -1), italic: true };
			return { text: part };
		});
}

/** The blocks under a heading, up to the next heading of the same level or higher. */
export function section(blocks: Block[], title: string): Block[] {
	const start = blocks.findIndex((b) => b.kind === 'heading' && b.text === title);
	if (start < 0) throw new Error(`The rulebook has no heading "${title}".`);
	const { level } = blocks[start] as Extract<Block, { kind: 'heading' }>;
	const end = blocks.findIndex((b, i) => i > start && b.kind === 'heading' && b.level <= level);
	return blocks.slice(start + 1, end < 0 ? undefined : end);
}

/** The blocks before the first heading. */
export function intro(blocks: Block[]): Block[] {
	const end = blocks.findIndex((b) => b.kind === 'heading');
	return end < 0 ? blocks : blocks.slice(0, end);
}

export const paragraphs = (blocks: Block[]) => blocks.filter((b) => b.kind === 'para');

/** Each heading that the printed book asks for, by chapter. The tests check that they exist. */
export const BOOK_HEADINGS: Record<string, string[]> = {
	welcome: ['What Playing This Game Looks Like', 'The Diner', 'Who Sends It', 'What You Bring', 'The Sessions', 'Three Things Arrive', 'Recipe Cards', 'Order Tickets on the Rail', 'The Chalkboard', 'Why These Three?', 'The Deck'],
	'session-0': ['Restaurant Name', 'Restaurant Tagline', 'Draw Your Restaurant', 'Create Your Characters', 'The Menu'],
	'your-crew': ['Your Name', 'Your Class', 'Your Personality', 'Your Calling'],
	'the-job': ['The Job Arrives', 'The Four Flips', 'The Job Card', 'Flip 1: Client', 'Client Names', 'Flip 2: Event', 'Flip 3: Location', 'Place Names', 'Flip 4: Urgency'],
	explore: ['Into the Unknown', 'How It Works', 'Suit Guide', 'Ingredient Names', 'Red Cards: Organic Encounters', 'Black Cards: Inorganic Encounters'],
	cook: ['The Cook-Down', 'Cooking', 'Red Cards: Edible Components', 'Black Cards: Presentational'],
	present: ['The Moment', 'The Pitch', 'The Reaction', 'After'],
	extras: ['Dish Name Generator', 'Complication Table', 'Play examples in different worlds'],
};
