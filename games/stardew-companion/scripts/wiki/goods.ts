// Joins each thing to what a machine makes from it, such as Potato to Pickles and Milk to Cheese.
import type { Choice, GoodPrice, Group, Item, ItemId, MadeFromAny, Quality } from '../../src/core/types.ts';
import { readFish, readNamedRows } from './bonuses.ts';
import type { Pages } from './items.ts';
import { capital, findTables, findTemplates, plain, readTable, section, slug } from './wikitext.ts';

/** Each of these pages has a table with everything in the group. */
const GROUP_PAGES: Partial<Record<Group, string>> = { fruit: 'Fruits', vegetable: 'Vegetables', flower: 'Flowers' };

/** What a machine gives for each choice, such as gold quality Cheese for Large Milk. The key is "large-milk cheese". */
export type Outputs = { byPair: Map<string, Pick<Choice, 'yields' | 'quality'>>; raisedByRancher: Set<ItemId>; knownToRancher: Set<ItemId> };

export function joinGoods(items: Item[], pages: Pages, { byPair }: Outputs) {
	const byId = new Map(items.map((item) => [item.id, item]));
	const setGroup = (id: ItemId, group: Group) => {
		const item = byId.get(id);
		if (!item || item.group) return;
		item.group = group;
		if (item.kind === 'Crop') item.kind = capital(group);
	};
	for (const [group, title] of Object.entries(GROUP_PAGES) as [Group, string][]) for (const { id } of readNamedRows(pages[title])) setGroup(id, group);
	for (const id of readFish(pages.Fish)) setGroup(id, 'fish');
	for (const id of readWildFood(pages['Preserves Jar Productivity'])) setGroup(id, byId.get(id)?.kind === 'Mushroom' ? 'mushroom' : 'forage');

	const find = (name: string): ItemId | undefined => [slug(name), slug(name).replace(/s$/, '')].find((id) => byId.has(id));
	for (const item of items) {
		if (item.machine && !NOT_TO_SELL.has(item.id)) Object.assign(item, readMadeFrom(item, pages[item.page ?? item.name] ?? '', find));
		if (item.oneOf) item.oneOf = withTwins(item.oneOf.map((choice) => ({ ...choice, ...byPair.get(`${choice.item} ${item.id}`) })), items);
		const inside = readInside(item, pages[item.name] ?? '', items);
		if (inside.length > 0) item.contains = inside;
	}
	joinRoe(byId, pages);
}

/** Nobody makes bait for the gold. */
const NOT_TO_SELL = new Set(['targeted-bait']);

/** A Brown Egg works like the Egg that it shares a page with. */
function withTwins(choices: Choice[], items: Item[]): Choice[] {
	return choices.flatMap((choice) => {
		const page = items.find((item) => item.id === choice.item)!.name;
		return [choice, ...items.filter((item) => item.page === page && item.id !== choice.item).map((twin) => ({ ...choice, item: twin.id }))];
	});
}

/** The rows of the jar table with the type "Forage". */
export function readWildFood(page = ''): ItemId[] {
	return findTables(page)
		.flatMap(({ source }) => readTable(source))
		.flatMap(([name, type]) => (type?.text.trim() === 'Forage' ? findTemplates(name.text, 'Name').slice(0, 1).map(({ args }) => slug(args[0])) : []));
}

/** The table of animal products has a row for each input, quality and skill. The first plain row shows what the machine gives. The table of the Furnace shows the 3 Refined Quartz of a Fire Quartz. */
export function readOutputs(pages: Pages): Outputs {
	const outputs: Outputs = { byPair: new Map(), raisedByRancher: new Set(), knownToRancher: new Set() };
	const plainPrices = new Map<ItemId, number>();
	for (const cells of findTables(pages['Animal Products Profitability']).flatMap(({ source }) => readTable(source))) {
		if (cells.length < 7 || cells[1].text.trim() !== 'Regular') continue;
		const [input, output] = [readName(cells[0].text), readName(cells[4].text)];
		const skill = cells[2].text.replace(/\[\[File:[^\]]*\]\]/g, '').trim();
		if (!input || !output) continue;
		const pair = `${input.id} ${output.id}`;
		const prices: [ItemId, number][] = [[input.id, Number(cells[3].text)], [output.id, Number(cells[6].text) / output.count]];
		if (skill === '&mdash;' && !outputs.byPair.has(pair)) {
			const quality = /(Silver|Gold|Iridium)$/.exec(cells[5].text.trim())?.[1].toLowerCase() as Quality | undefined;
			outputs.byPair.set(pair, { ...(output.count > 1 ? { yields: output.count } : {}), ...(quality ? { quality } : {}) });
			for (const [id, price] of prices) if (!plainPrices.has(id)) plainPrices.set(id, price);
		}
		if (skill === 'Rancher') {
			for (const [id, price] of prices) {
				outputs.knownToRancher.add(id);
				if (price > (plainPrices.get(id) ?? Infinity)) outputs.raisedByRancher.add(id);
			}
		}
	}
	for (const [from, to] of findTables(pages.Furnace).flatMap(({ source }) => readTable(source))) {
		const [input, output] = [readName(from?.text ?? ''), readName(to?.text ?? '')];
		if (input && output && output.count > 1) outputs.byPair.set(`${input.id} ${output.id}`, { yields: output.count });
	}
	return outputs;
}

/** "{{Name|Mayonnaise|3}}" or "[[File:Egg.png]] [[Egg]]". */
function readName(text: string): { id: ItemId; count: number } | undefined {
	const [template] = findTemplates(text, 'Name');
	if (template) return { id: slug(template.args[0]), count: Number(template.args[1] ?? 1) || 1 };
	const link = /\[\[(?!File:)([^\]|]+)\]\]\s*$/.exec(text)?.[1];
	return link ? { id: slug(link), count: 1 } : undefined;
}

/** What can be in a geode: the tables on its page, and each mineral that names it as a source. */
function readInside(geode: Item, page: string, items: Item[]): ItemId[] {
	if (!page.includes('[[Category:Geodes]]')) return [];
	const inTables = new Set(readNamedRows(section(page, `(?:${geode.name} )?Contents`)).map(({ id }) => id));
	return items.filter((item) => inTables.has(item.id) || (item.kind === 'Mineral' && item.source?.split(', ').includes(geode.name))).map((item) => item.id);
}

/** Roe takes its price from the fish. The jar table names each fish that has it. */
function joinRoe(byId: Map<ItemId, Item>, pages: Pages) {
	const fish = findTables(pages['Preserves Jar Productivity'])
		.flatMap(({ source }) => readTable(source))
		.flatMap(([name]) => /^\[\[([^\]|]+)\]\] \[\[Roe\]\]$/.exec(name?.text.replace(/\[\[File:[^\]]*\]\]\s*/g, '').trim() ?? '')?.[1] ?? []);
	const roe = byId.get('roe');
	const [, plus, share] = /^(\d+) \+ \(Base Fish Price \/ (\d+)\)$/.exec(roe?.sellNote ?? '') ?? [];
	if (!roe || !share) return;
	roe.pricing = { times: 1 / Number(share), plus: Number(plus) };
	roe.oneOf = [...new Set(fish.map(slug))].filter((id) => byId.has(id)).map((item) => ({ item, count: 1 }));
	const aged = byId.get('aged-roe');
	const times = Number(/^(\d+) × Roe Price/.exec(aged?.sellNote ?? '')?.[1] ?? 0);
	if (aged && times) aged.pricing = { times, plus: 0 };
}

type MadeFrom = Pick<Item, 'madeFromAny' | 'pricing' | 'oneOf' | 'fuel'>;

function readMadeFrom(item: Item, page: string, find: (name: string) => ItemId | undefined): MadeFrom {
	const { note, fuel } = withoutFuel(item.ingredientsNote);
	const madeFromAny = readAnyOf(note, page, find);
	const pricing = madeFromAny && (readGoodPrice(item.sellNote) ?? readHoneyPrice(page, item.sellPrice));
	if (madeFromAny && pricing) return { madeFromAny, pricing, ...fuel };
	const oneOf = readOneOf(note, find);
	return oneOf ? { oneOf, ...fuel } : {};
}

/** A Furnace and a Fish Smoker burn one Coal for each good. "Any Fish (1), Coal ×1" is "Any Fish (1)" with fuel. */
export function withoutFuel(note: string | undefined): { note?: string; fuel?: { fuel: ItemId } } {
	const rest = note?.replaceAll(', Coal ×1', '');
	return rest === note ? { note } : { note: rest, fuel: { fuel: 'coal' } };
}

/** "Any Fruit except Grapes (5)", "Any vegetable or foraged item" or "Various flowers". */
export function readAnyOf(note: string | undefined, page: string, find: (name: string) => ItemId | undefined): MadeFromAny | undefined {
	if (!note || !/^(?:Any|Various) /.test(note)) return undefined;
	const groups = GROUP_WORDS.flatMap(([word, group]) => (word.test(note) ? [group] : []));
	if (groups.length === 0) return undefined;
	const others = groups.includes('flower') ? withoutHoney(page) : [...note.matchAll(/(?:other than|except) ([^()]+)/g)].flatMap(([, names]) => names.split(/, & |, | & | and /));
	const except = others.flatMap((name) => find(name.trim()) ?? []);
	return { groups, count: Number(/\((\d+)\)/.exec(note)?.[1] ?? 1), ...(except.length > 0 ? { except } : {}) };
}

/** Mushrooms are foraged too, so "other than Mushrooms" has to be looked for. */
const GROUP_WORDS: [RegExp, Group][] = [
	[/\bfruit\b/i, 'fruit'],
	[/\bvegetable\b/i, 'vegetable'],
	[/\bflowers\b/i, 'flower'],
	[/\bfish\b/i, 'fish'],
	[/\bforaged item\b/i, 'forage'],
	[/\bmushrooms\b(?<!other than mushrooms)|\bforaged item\b(?!.*other than Mushrooms)/i, 'mushroom'],
];

/** "Flowers not listed below (i.e., Crocus and Sweet Pea) do not influence the price of honey." */
function withoutHoney(page: string): string[] {
	const sentence = /not listed below([^\n]*?)do not influence/.exec(page)?.[1] ?? '';
	return [...sentence.matchAll(/\[\[([^\]|]+)\]\]/g)].map(([, name]) => name);
}

/** "7.5 × Fruit Base Price + 25", also with brackets around the first part. */
export function readGoodPrice(note: string | undefined): GoodPrice | undefined {
	const [, times, plus] = /^([\d.]+) × [^+(]*(?:\([^)]*\))?(?:\+ (\d+))?$/.exec(note?.replace(/^\(([^)]*)\)/, '$1') ?? '') ?? [];
	return times ? { times: Number(times), plus: Number(plus ?? 0) } : undefined;
}

/** Honey costs the same with no flower, and "base flower sell price × 2" comes on top. */
function readHoneyPrice(page: string, plus: number | null): GoodPrice | undefined {
	const times = /base flower sell price &times; (\d+)/.exec(page)?.[1];
	return times && plus !== null ? { times: Number(times), plus } : undefined;
}

/** "Corn ×1 or Sunflower ×1". A comma means that it needs two things at once. */
export function readOneOf(note: string | undefined, find: (name: string) => ItemId | undefined): Choice[] | undefined {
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
