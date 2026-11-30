/** The rulebook, built into the app, so it reads and prints with no network. */
import type { Chapter } from '../core/rulebook.ts';
import { parseChapter } from '../core/rulebook.ts';

const files = import.meta.glob<string>('../../rules/*.md', { query: '?raw', import: 'default', eager: true });

export const CHAPTERS: Chapter[] = Object.entries(files)
	.map(([path, source]) => parseChapter(path.split('/').pop()!.replace('.md', ''), source))
	.sort((a, b) => a.order - b.order);

export function chapter(id: string): Chapter {
	const found = CHAPTERS.find((c) => c.id === id);
	if (!found) throw new Error(`The rulebook has no chapter "${id}".`);
	return found;
}
