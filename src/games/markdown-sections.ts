import { readFileSync } from 'node:fs';
import { join } from 'node:path';

export type MarkdownSection = {
	title: string;
	id: string;
	body: string;
};

export type ParsedGameMarkdown = {
	intro: string;
	sections: MarkdownSection[];
	hasDevlog: boolean;
};

function slugify(title: string): string {
	return title
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/(^-|-$)/g, '');
}

export function readGameMarkdown(slug: string): ParsedGameMarkdown {
	const file = join(process.cwd(), 'src/content/games', slug, 'index.md');
	const raw = readFileSync(file, 'utf8');
	const bodyStart = raw.indexOf('\n---\n', 4);
	const markdown = bodyStart >= 0 ? raw.slice(bodyStart + 5).trimStart() : '';

	const chunks = markdown.split(/^## /m);
	const intro = chunks[0]?.trim() ?? '';
	const sections: MarkdownSection[] = [];

	for (let i = 1; i < chunks.length; i++) {
		const chunk = chunks[i] ?? '';
		const newline = chunk.indexOf('\n');
		const title = (newline >= 0 ? chunk.slice(0, newline) : chunk).trim();
		const body = (newline >= 0 ? chunk.slice(newline + 1) : '').trim();
		sections.push({ title, id: slugify(title), body });
	}

	const hasDevlog = sections.some((s) => s.title.toLowerCase() === 'devlog');

	return { intro, sections, hasDevlog };
}