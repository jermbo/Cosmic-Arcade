// Which skills raise the price of an item. The wiki says it in tables with the higher prices, or in a sentence on the page.
import type { Animal, Item, ItemId, PriceSkill } from '../../src/core/types.ts';
import type { Outputs } from './goods.ts';
import type { Pages } from './items.ts';
import { findTables, readTable, slug } from './wikitext.ts';

/** Each table shows the price with the skill, as this part of a template. Things that do not get the bonus have no such price. */
const RAISED_PRICE = { tiller: 'pm=1.1}}', fisher: 'pm=1.25}}' } as const;

export function joinBonuses(items: Item[], pages: Pages, animals: Animal[], { raisedByRancher, knownToRancher }: Outputs) {
	const crops = new Set(['Fruits', 'Vegetables', 'Flowers'].flatMap((title) => namesWithPrice(pages[title], RAISED_PRICE.tiller)));
	const fish = new Set(readFish(pages.Fish));
	const gems = new Set(readGems(pages.Minerals));
	const fromAnimals = new Set(animals.flatMap((animal) => animal.gives));

	for (const item of items) {
		const page = pages[item.page ?? item.name] ?? '';
		const isRaisedByRancher = raisedByRancher.has(item.id) || (fromAnimals.has(item.id) && !knownToRancher.has(item.id));
		const has: Record<PriceSkill, boolean> = {
			tiller: crops.has(item.id),
			rancher: isRaisedByRancher,
			artisan: getsArtisanBonus(item, page),
			blacksmith: /with the \[\[[^\]]*\|Blacksmith profession\]\]/i.test(page) && item.kind === 'Resource',
			gemologist: gems.has(item.id),
			fisher: fish.has(item.id) || /benefits? from the \[\[[^\]]*\|Fisher\]\]/.test(page),
			angler: fish.has(item.id) || /benefits? from [^.\n]*\|Angler\]\]/.test(page),
			tapper: /instead from the \[\[[^\]]*\|Tapper Profession\]\]/.test(page),
		};
		const bonuses = (Object.keys(has) as PriceSkill[]).filter((skill) => has[skill]);
		if (bonuses.length > 0) item.bonuses = bonuses;
	}
}

/** Coffee and Oil are artisan goods with no bonus, and their pages say so. The syrup of a tapper has a bonus of its own. */
const getsArtisanBonus = (item: Item, page: string): boolean => item.kind === 'Artisan good' && !/does not benefit from the \[\[[^\]]*Artisan/.test(page);

/** Algae and jellies are on the page of the fish too, but the game does not count them as fish. They have no higher price. */
export const readFish = (page: string): ItemId[] => namesWithPrice(page, RAISED_PRICE.fisher);

function namesWithPrice(page = '', price: string): ItemId[] {
	return readNamedRows(page).flatMap(({ id, cells }) => (cells.some((text) => text.includes(price)) ? [id] : []));
}

/** The tables of minerals have a price, and a higher one for a Gemologist. */
export function readGems(page = ''): ItemId[] {
	return readNamedRows(page).flatMap(({ id, cells }) => {
		const [plain, raised] = cells.flatMap((text) => Number(/^\{\{Price\|(\d+)\}\}$/.exec(text)?.[1] ?? NaN) || []);
		return raised > plain ? [id] : [];
	});
}

/** The rows of every table on a page that name one item in a cell of its own. */
export function readNamedRows(page = ''): { id: ItemId; cells: string[] }[] {
	return findTables(page)
		.flatMap(({ source }) => readTable(source))
		.flatMap((row) => {
			const cells = row.map(({ text }) => text.trim());
			const name = cells.map((text) => /^\[\[([^\]|]+)\]\]$/.exec(text)?.[1]).find(Boolean);
			return name ? [{ id: slug(name), cells }] : [];
		});
}
