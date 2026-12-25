// Reads the villagers and their gift tastes.
import type { ItemId, Season, UniversalGifts, Villager } from '../../src/core/types.ts';
import type { Gaps } from './gaps.ts';
import type { Pages } from './items.ts';
import { findTables, findTemplates, plain, readInfobox, readTable, section, slug } from './wikitext.ts';
import type { Fields } from './wikitext.ts';

type Taste = 'love' | 'like' | 'neutral' | 'dislike' | 'hate';
/** The taste of each villager for one item. */
type TasteRow = Map<string, Taste>;

/** A gift is universal when more than half of the villagers love it, or love or like it. */
const MOST = 0.5;

export function readVillagers(pages: Pages, itemPages: Map<string, ItemId[]>, gaps: Gaps): { villagers: Villager[]; universal: UniversalGifts } {
	const names = readGiftableNames(pages.Villagers);
	const tastes = readTastes(pages, itemPages, names, gaps);
	const universal = findUniversal(tastes, names.length);
	return { villagers: names.map((name) => readVillager(name, pages[name], tastes, universal, gaps)), universal };
}

/** The Villagers page lists who takes gifts first, and the others under their own heading. */
function readGiftableNames(page: string): string[] {
	const giftable = page.slice(0, page.indexOf('==Non-giftable NPCs=='));
	return [...giftable.matchAll(/\|link=([^\n|]+)/g)].map((match) => match[1].trim()).sort();
}

function readTastes(pages: Pages, itemPages: Map<string, ItemId[]>, names: string[], gaps: Gaps): Map<ItemId, TasteRow> {
	const tastes = new Map<ItemId, TasteRow>();
	for (const [title, page] of Object.entries(pages)) {
		const lists = findTemplates(page, 'GiftsByItem');
		const ids = itemPages.get(title);
		if (lists.length === 0 || !ids) continue;
		// Jelly and Pickles share a page, and each has its own list. Brown and white eggs share one list.
		lists.forEach((list, at) => {
			const row = readTasteRow(lists.length > 1 ? `${title} (list ${at + 1})` : title, list.fields, names, gaps);
			for (const id of lists.length > 1 ? [ids[at]] : ids) tastes.set(id, row);
		});
	}
	return tastes;
}

function readTasteRow(title: string, fields: Fields, names: string[], gaps: Gaps): TasteRow {
	const row: TasteRow = new Map();
	for (const taste of ['love', 'like', 'neutral', 'dislike', 'hate'] as const) {
		for (const name of (fields[taste] ?? '').split(',').map((part) => part.trim())) {
			if (!name) continue;
			if (row.has(name)) gaps.add('Gift tastes that the wiki lists twice', `${title}: ${name} is in "${row.get(name)}" and "${taste}". The app uses "${row.get(name)}".`);
			else row.set(name, taste);
		}
	}
	for (const name of names) if (!row.has(name)) gaps.add('Gift tastes that are missing', `${title}: ${name}`);
	return row;
}

function findUniversal(tastes: Map<ItemId, TasteRow>, villagerCount: number): UniversalGifts {
	const most = villagerCount * MOST;
	const count = (row: TasteRow, wanted: Taste[]) => [...row.values()].filter((taste) => wanted.includes(taste)).length;
	const loves = [...tastes].filter(([, row]) => count(row, ['love']) > most).map(([id]) => id);
	const likes = [...tastes].filter(([id, row]) => !loves.includes(id) && count(row, ['love', 'like']) > most).map(([id]) => id);
	return { loves: loves.sort(), likes: likes.sort() };
}

function readVillager(name: string, page: string, tastes: Map<ItemId, TasteRow>, universal: UniversalGifts, gaps: Gaps): Villager {
	const fields = readInfobox(page)?.fields ?? {};
	const [, season, day] = /^(Spring|Summer|Fall|Winter) (\d+)/i.exec(plain(fields.birthday) ?? '') ?? [];
	const birthday = season ? { season: season.toLowerCase() as Season, day: Number(day) } : null;
	if (!birthday) gaps.add('Villagers with no birthday', name);
	const home = plain(fields.address);
	if (!home) gaps.add('Villagers with no address', name);

	const having = (wanted: Taste) => [...tastes].filter(([, row]) => row.get(name) === wanted).map(([id]) => id);
	const loved = having('love');
	const liked = having('like');
	return {
		id: slug(name),
		name,
		birthday,
		home,
		canMarry: /^yes/i.test(fields.marriage ?? fields.Marriage ?? ''),
		loves: loved.filter((id) => !universal.loves.includes(id)).sort(),
		likes: liked.filter((id) => !universal.likes.includes(id) && !universal.loves.includes(id)).sort(),
		exceptions: [...universal.loves, ...universal.likes].filter((id) => !loved.includes(id) && !liked.includes(id)).sort(),
	};
}

/** The items on a villager's own page, to check the two sources against each other. The first cell of a row is the picture. */
export function readGiftTable(page: string, heading: 'Love' | 'Like'): string[] {
	const tables = findTables(section(section(page, 'Gifts'), heading));
	return tables.flatMap(({ source }) =>
		readTable(source)
			.filter((row) => row.length > 2 && row[0].text.startsWith('[[File:') && !/colspan/.test(row[1].attributes))
			.map((row) => plain(row[1].text))
			.filter((name) => name !== null),
	);
}
