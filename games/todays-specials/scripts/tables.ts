// Writes the card tables from src/data/tables.json into the rulebook pages of the site.
//   npm run tables -w todays-specials         writes them
//   npm run tables:check -w todays-specials   fails when a page and the data differ
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { Table, TableId } from '../src/core/tables.ts';
import { TABLES } from '../src/core/tables.ts';

const RULES = fileURLToPath(new URL('../../../src/content/games/todays-specials/rules/', import.meta.url));
const BLOCK = /<!-- table:(\w+) -->\n[\s\S]*?<!-- \/table -->/g;

function markdown({ head, italic = [], rows }: Table) {
	const line = (cells: string[]) => `| ${cells.join(' | ')} |`;
	const body = rows.map((row) => line(row.map((cell, i) => (italic.includes(i) ? `_${cell}_` : cell))));
	return [line(head), line(head.map(() => '---')), ...body].join('\n');
}

const check = process.argv.includes('--check');
const found = new Set<string>();
const stale: string[] = [];

for (const file of readdirSync(RULES).filter((f) => f.endsWith('.md'))) {
	const before = readFileSync(RULES + file, 'utf8').replace(/\r\n/g, '\n');
	const after = before.replace(BLOCK, (_, id: string) => {
		const table = TABLES[id as TableId];
		if (!table) throw new Error(`${file} asks for the table "${id}", which tables.json does not have.`);
		found.add(id);
		return `<!-- table:${id} -->\n\n${markdown(table)}\n\n<!-- /table -->`;
	});
	if (after === before) continue;
	if (check) stale.push(file);
	else writeFileSync(RULES + file, after);
}

const missing = Object.keys(TABLES).filter((id) => !found.has(id));
if (missing.length) throw new Error(`No rulebook page shows these tables: ${missing.join(', ')}`);
if (stale.length) throw new Error(`These pages differ from tables.json: ${stale.join(', ')}. Run: npm run tables -w todays-specials`);
console.log(check ? 'The rulebook tables match.' : `Wrote ${found.size} tables.`);
