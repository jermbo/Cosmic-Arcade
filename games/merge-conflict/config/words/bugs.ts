// The names of the bugs, for a screen reader.
import type { BugKindId } from '../ids.ts';
import type { BugWords } from '../shapes.ts';

export const BUG_WORDS: Record<BugKindId, BugWords> = {
	bug: { name: 'Bug' },
	big: { name: 'Big Bug' },
	gold: { name: 'Gold Bug (it is a feature)' },
};
