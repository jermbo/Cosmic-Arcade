// Small helpers to read the wiki's text format.

export type Fields = Record<string, string>;
export type Infobox = { type: string; fields: Fields };

const PAIRS: Record<string, string> = { '{{': '}}', '[[': ']]', '{|': '|}' };

export function slug(name: string): string {
	return name
		.normalize('NFD')
		.replace(/[\u0300-\u036f'’.]/g, '')
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-|-$/g, '');
}

/** Splits text at a separator, but not inside a template, a link or a table. */
export function splitTop(text: string, separator: string): string[] {
	const parts: string[] = [];
	const open: string[] = [];
	let start = 0;
	for (let at = 0; at < text.length; at++) {
		const two = text.slice(at, at + 2);
		if (open.length === 0 && text.startsWith(separator, at)) {
			parts.push(text.slice(start, at));
			at += separator.length - 1;
			start = at + 1;
		} else if (open.length > 0 && two === open.at(-1)) {
			open.pop();
			at++;
		} else if (two in PAIRS && !(two === '{|' && text[at + 2] === '}')) {
			open.push(PAIRS[two]);
			at++;
		}
	}
	return [...parts, text.slice(start)];
}

/** The text from `start` (at an opening "{{" or "{|") to its own end, both included. */
export function balanced(text: string, start: number): string {
	const open: string[] = [];
	for (let at = start; at < text.length; at++) {
		const two = text.slice(at, at + 2);
		if (open.length > 0 && two === open.at(-1)) {
			open.pop();
			at++;
			if (open.length === 0) return text.slice(start, at + 1);
		} else if (two in PAIRS) {
			open.push(PAIRS[two]);
			at++;
		}
	}
	return text.slice(start);
}

/** The words and the named values of a template: "{{Name|Wood|99}}" gives args ["Wood", "99"]. */
export function readTemplate(source: string): { name: string; args: string[]; fields: Fields } {
	const [name, ...parts] = splitTop(source.slice(2, -2), '|');
	const args: string[] = [];
	const fields: Fields = {};
	for (const part of parts) {
		const equals = part.indexOf('=');
		const key = part.slice(0, equals).trim();
		if (equals > 0 && /^[\w ]+$/.test(key)) fields[key] = part.slice(equals + 1).trim();
		else args.push(part.trim());
	}
	return { name: name.trim(), args, fields };
}

export function readInfobox(page: string): Infobox | null {
	// Recipe pages wrap the template name, so that other pages can reuse the box.
	const text = page.replace(/\{\{\{\{\{1\|([^}]*)\}\}\}/g, '{{$1');
	const match = /\{\{\s*infobox/i.exec(text);
	if (!match) return null;
	const { name, fields } = readTemplate(balanced(text, match.index));
	return { type: name.toLowerCase(), fields };
}

/** Every template with this name, in order. */
export function findTemplates(text: string, name: string): ReturnType<typeof readTemplate>[] {
	return [...text.matchAll(new RegExp(`\\{\\{\\s*${name}\\s*\\|`, 'gi'))].map((match) => readTemplate(balanced(text, match.index)));
}

/** The words of a template, as a person reads them on the page. */
function templateText(source: string): string {
	const { name, args } = readTemplate(source);
	const [first = '', second = ''] = args;
	switch (name.toLowerCase()) {
		case 'name':
			if (!second || second === first) return `, ${first}, `;
			return /^[\d,.]+$/.test(second) ? `, ${first} ×${second}, ` : `, ${first} (${second}), `;
		case 'npc':
			return second ? `, ${first} (${second}), ` : `, ${first}, `;
		case 'price':
			return `${addCommas(first)}${second ? ` ${second}` : 'g'}`;
		case 'season':
			return second ? `${capital(first)} ${second}` : capital(first);
		case 'quality':
			return `${capital(second)} ${first}`;
		case '!':
			return '|';
		default:
			return '';
	}
}

export function addCommas(number: string): string {
	return number.replace(/,/g, '').replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

export function capital(word: string): string {
	return word.charAt(0).toUpperCase() + word.slice(1);
}

const ENTITIES: Record<string, string> = { '&nbsp;': ' ', '&amp;': '&', '&times;': '×', '&#8776;': '≈', '&ndash;': '–', '&quot;': '"', '&lt;': '<', '&gt;': '>', '&frac12;': '½' };

/** Plain text, with commas between the parts of a list. An empty answer is null. */
export function plain(source: string | undefined): string | null {
	if (!source) return null;
	let text = source
		.replace(/<!--[\s\S]*?-->/g, '')
		.replace(/<ref[^>]*\/>/g, '')
		.replace(/<ref[\s\S]*?<\/ref>/g, '')
		.replace(/\[\[File:[^\]]*\]\]/gi, '');
	// From the inside out, because a template can hold another one.
	for (let before = ''; before !== text; ) {
		before = text;
		text = text.replace(/\{\{[^{}]*\}\}/g, templateText);
	}
	text = text
		.replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1')
		.replace(/\[https?:\S+ ([^\]]*)\]/g, '$1')
		.replace(/<br\s*\/?\s*>|<\/li>|<\/p>|<\/tr>|\n\*+|\n|•/gi, ', ')
		.replace(/<[^>]*>/g, '')
		.replace(/'{2,}/g, '')
		.replace(/&[#\w]+;/g, (entity) => ENTITIES[entity] ?? ' ')
		.replace(/^\s*\*/, '')
		.replace(/\s+/g, ' ')
		// A comma inside a number, such as 25,000, stays as it is.
		.replace(/(?<!\d(?=,\d{3}))(\s*,)+\s*/g, ', ')
		.replace(/([:(])\s*, /g, '$1 ')
		.replace(/\( /g, '(')
		.replace(/,? *\)/g, ')')
		.replace(/, (and|or|in|on|from|with|at|during|\()/g, ' $1')
		.replace(/\b(and|or|a|the|by|from|to|of|in|with), /g, '$1 ')
		.replace(/\s*(?:[.,]\s*){2,}/g, (marks) => (marks.includes('.') ? '. ' : ', '))
		.replace(/^[\s,;.]+|[\s,;]+$/g, '')
		.replace(/ \./g, '.');
	return text || null;
}

export function toNumber(text: string | null | undefined): number | null {
	const digits = text?.replace(/,/g, '').match(/^\s*(\d+)\s*g?\s*$/);
	return digits ? Number(digits[1]) : null;
}

export type Cell = { attributes: string; text: string };

/** The rows of a wiki table. Nested tables stay whole, inside the text of their cell. */
export function readTable(source: string): Cell[][] {
	const body = source.slice(2, -2);
	return splitTop(`${body.slice(body.indexOf('\n'))}\n`, '\n|-')
		.map((row) => readCells(row.replace(/^[^\n]*/, '')))
		.filter((cells) => cells.length > 0);
}

function readCells(row: string): Cell[] {
	return splitTop(row.replace(/\n!/g, '\n|'), '\n|')
		.slice(1)
		.flatMap((line) => splitTop(line, '||'))
		.map((cell) => {
			const [attributes, ...rest] = splitTop(cell, '|');
			const hasAttributes = rest.length > 0 && /^[^[{<]*=/.test(attributes);
			return hasAttributes ? { attributes, text: rest.join('|').trim() } : { attributes: '', text: cell.trim() };
		});
}

/** Every table in the text, in order. */
export function findTables(text: string): { at: number; source: string }[] {
	const tables: { at: number; source: string }[] = [];
	for (let at = text.indexOf('{|'); at >= 0; at = text.indexOf('{|', at)) {
		const source = balanced(text, at);
		tables.push({ at, source });
		at += source.length;
	}
	return tables;
}

/** The text under a heading, up to the next heading of the same or a higher level. */
export function section(page: string, heading: string): string {
	const match = new RegExp(`^(=+)\\s*(?:\\[\\[)?${heading}(?:\\]\\])?\\s*\\1\\s*$`, 'm').exec(page);
	if (!match) return '';
	const rest = page.slice(match.index + match[0].length);
	const end = new RegExp(`^={2,${match[1].length}}[^=]`, 'm').exec(rest);
	return end ? rest.slice(0, end.index) : rest;
}
