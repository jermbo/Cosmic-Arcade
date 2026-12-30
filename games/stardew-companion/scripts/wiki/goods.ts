// Joins the plants to what a machine makes from them, such as Potato to Pickles.
import type { GoodPrice, Item, ItemCount, ItemId, MadeFromAny, PlantGroup } from '../../src/core/types.ts';
import type { Pages } from './items.ts';
import { capital, findTables, plain, readTable, slug } from './wikitext.ts';

/** Each of these pages has a table with every plant of the group. */
const GROUP_PAGES: Record<PlantGroup, string> = { fruit: 'Fruits', vegetable: 'Vegetables', flower: 'Flowers' };

export function joinGoods(items: Item[], pages: Pages) {
	const byId = new Map(items.map((item) => [item.id, item]));
	for (const [group, title] of Object.entries(GROUP_PAGES) as [PlantGroup, string][]) {
		for (const { id, hasTillerPrice } of readGroup(pages[title])) {
			const plant = byId.get(id);
			if (!plant) continue;
			plant.group = group;
			if (hasTillerPrice) plant.bonus = 'tiller';
			if (plant.kind === 'Crop') plant.kind = capital(group);
		}
	}
	const find = (name: string): ItemId | undefined => [slug(name), slug(name).replace(/s$/, '')].find((id) => byId.has(id));
	for (const item of items) {
		const page = pages[item.page ?? item.name] ?? '';
		if (getsArtisanBonus(item, page)) item.bonus = 'artisan';
		if (item.machine) Object.assign(item, readMadeFrom(item, page, find));
	}
}

/** The plants of a table. The wiki gives a Tiller price only to a plant that gets the bonus. For a wild fruit it is empty or partly hidden. */
export function readGroup(page = ''): { id: ItemId; hasTillerPrice: boolean }[] {
	return findTables(page)
		.flatMap(({ source }) => readTable(source))
		.flatMap((cells) => {
			const name = cells.map(({ text }) => /^\[\[([^\]|]+)\]\]$/.exec(text.trim())?.[1]).find(Boolean);
			return name ? [{ id: slug(name), hasTillerPrice: cells.some(({ text }) => text.includes('pm=1.1}}')) }] : [];
		});
}

/** Coffee and Oil are artisan goods with no bonus, and their pages say so. The syrup of a tapper has a bonus of its own. */
const getsArtisanBonus = (item: Item, page: string): boolean => item.kind === 'Artisan good' && item.machine !== 'tapper' && !/does not benefit from the \[\[[^\]]*Artisan/.test(page);

type MadeFrom = Pick<Item, 'madeFromAny' | 'pricing' | 'oneOf'>;

function readMadeFrom(item: Item, page: string, find: (name: string) => ItemId | undefined): MadeFrom {
	const madeFromAny = readAnyOf(item.ingredientsNote, page, find);
	const pricing = madeFromAny && (readGoodPrice(item.sellNote) ?? readHoneyPrice(page, item.sellPrice));
	if (madeFromAny && pricing) return { madeFromAny, pricing };
	const oneOf = readOneOf(item.ingredientsNote, find);
	return oneOf ? { oneOf } : {};
}

/** "Any Fruit except Grapes (5)", "Any vegetable (1) (other than Wheat, Hops, & Tea Leaves) or …" or "Various flowers". */
export function readAnyOf(note: string | undefined, page: string, find: (name: string) => ItemId | undefined): MadeFromAny | undefined {
	const first = note?.split(/ or Any /)[0] ?? '';
	const group = /^(?:Any|Various) (fruit|vegetable|flower)/i.exec(first)?.[1].toLowerCase() as PlantGroup | undefined;
	if (!group) return undefined;
	const others = group === 'flower' ? withoutHoney(page) : (/(?:other than|except) ([^()]+)/.exec(first)?.[1] ?? '').split(/, & |, | & | and /);
	const except = others.flatMap((name) => find(name.trim()) ?? []);
	return { group, count: Number(/\((\d+)\)/.exec(first)?.[1] ?? 1), ...(except.length > 0 ? { except } : {}) };
}

/** "Flowers not listed below (i.e., Crocus and Sweet Pea) do not influence the price of honey." */
function withoutHoney(page: string): string[] {
	const sentence = /not listed below([^\n]*?)do not influence/.exec(page)?.[1] ?? '';
	return [...sentence.matchAll(/\[\[([^\]|]+)\]\]/g)].map(([, name]) => name);
}

/** "7.5 × Fruit Base Price + 25". */
export function readGoodPrice(note: string | undefined): GoodPrice | undefined {
	const [, times, plus] = /^([\d.]+) × [^+]*(?:\+ (\d+))?$/.exec(note ?? '') ?? [];
	return times ? { times: Number(times), plus: Number(plus ?? 0) } : undefined;
}

/** Honey costs the same with no flower, and "base flower sell price × 2" comes on top. */
function readHoneyPrice(page: string, plus: number | null): GoodPrice | undefined {
	const times = /base flower sell price &times; (\d+)/.exec(page)?.[1];
	return times && plus !== null ? { times: Number(times), plus } : undefined;
}

/** "Corn ×1 or Sunflower ×1". A comma means that it needs two things at once. */
export function readOneOf(note: string | undefined, find: (name: string) => ItemId | undefined): ItemCount[] | undefined {
	if (!note?.includes(' or ') || note.includes(',')) return undefined;
	const parts = note.split(' or ').map((part) => /^(.+) ×(\d+)$/.exec(part));
	const choices = parts.flatMap((part) => (part && find(part[1]) ? [{ item: find(part[1])!, count: Number(part[2]) }] : []));
	return choices.length === parts.length ? choices : undefined;
}

/** "3 Sugar per Beet" is 3. */
export function readYield(produces: string | undefined): number | undefined {
	const count = Number(/^(\d+) .* per /.exec(plain(produces) ?? '')?.[1] ?? 1);
	return count > 1 ? count : undefined;
}

const UNITS: Record<string, string> = { d: 'day', h: 'hour', m: 'minute', min: 'minute' };

/** The time of a machine in plain words: "6000m (≈4d)" is "about 4 days". */
export function readTime(text: string | null): string | undefined {
	if (!text) return undefined;
	const short = (/\(([^)]*)\)/.exec(text)?.[1] ?? text.replace(/^\d+ minutes or /, '')).replace(/,$/, '');
	return short
		.replace(/^≈/, 'about ')
		.replace(/^≤(.*)$/, '$1 or less')
		.replace(/(\d)-(\d)/, '$1 to $2')
		.replace(/([\d.]+)(d|h|min|m)\b/g, (_, count: string, unit: string) => `${count} ${UNITS[unit]}${count === '1' ? '' : 's'}`);
}
