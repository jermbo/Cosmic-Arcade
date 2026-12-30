// Turns each item page of the wiki into an Item.
import type { Animal, Item, ItemCount, Season } from '../../src/core/types.ts';
import { SEASONS } from '../../src/core/types.ts';
import { joinBonuses } from './bonuses.ts';
import { cropNotes, readGrowth, readHarvest, readSale, seedOf } from './crops.ts';
import type { Gaps } from './gaps.ts';
import { joinGoods, readOutputs, readTime, readYield } from './goods.ts';
import { checkCalendars, hasCalendar, readSpeedGro, readStages } from './speed-gro.ts';
import { addCommas, balanced, capital, findTables, findTemplates, plain, readInfobox, readTable, slug, toNumber } from './wikitext.ts';
import type { Fields } from './wikitext.ts';

export type Pages = Record<string, string>;

/** Pages with an item box that are not an item you can hold. */
const NOT_ITEMS = new Set([
	'Artifact Spot', 'Boulder', 'Error Item', 'Grass', 'Large Log', 'Large Stump', 'Seed Spot', 'Slime Ball', 'Supply Crate', 'Tea Bush', 'Weeds',
]);

/** Items that share the page of another item. */
const SAME_PAGE: Record<string, string[]> = {
	Egg: ['Brown Egg'],
	'Large Egg': ['Large Brown Egg'],
};

/** Tools that have a row in a table, and no page of their own. */
const TOOL_TABLES = ['Axes', 'Hoes', 'Pickaxes', 'Watering Cans', 'Pans'];

const KIND_BY_BOX: Record<string, string> = {
	'infobox furniture': 'Furniture',
	'infobox mousehat': 'Hat',
	'infobox fish': 'Fish',
	'infobox seed': 'Seed',
	'infobox weapon': 'Weapon',
	'infobox mineral': 'Mineral',
	'infobox artifact': 'Artifact',
	'infobox tool': 'Tool',
};

/** The first category that a page has decides its kind. */
const KIND_BY_CATEGORY: [string, string][] = [
	['Rings', 'Ring'],
	['Footwear', 'Footwear'],
	['Cooking', 'Dish'],
	['Artisan Goods', 'Artisan good'],
	['Animal Products', 'Animal product'],
	['Flowers', 'Flower'],
	['Vegetables', 'Vegetable'],
	['Fruit', 'Fruit'],
	['Fruits', 'Fruit'],
	['Multiple harvest crops', 'Crop'],
	['Mushrooms', 'Mushroom'],
	['Books', 'Book'],
	['Trinkets', 'Trinket'],
	['Bait', 'Bait'],
	['Fishing Tackle', 'Tackle'],
	['Fertilizer', 'Fertilizer'],
	['Trash', 'Trash'],
	['Monster Loot', 'Monster loot'],
	['Resources', 'Resource'],
	['Field Office donations', 'Fossil'],
	['Craftable items', 'Crafted'],
	['Craftable lighting', 'Crafted'],
	['Fences', 'Crafted'],
	['Special items', 'Special item'],
];

const FORAGE = /\[\[Category:(Spring|Summer|Fall|Winter|Mines|Desert|Beach) Forage/;

export function readItems(pages: Pages, animals: Animal[], gaps: Gaps): Item[] {
	const items = new Map<string, Item>();
	const add = (item: Item) => {
		if (!items.has(item.id)) items.set(item.id, item);
	};

	for (const [title, page] of Object.entries(pages)) {
		if (NOT_ITEMS.has(title) || title.startsWith('Modding:')) continue;
		const box = readInfobox(page);
		const kind = box && itemKind(box.type, page);
		if (!box || !kind) continue;
		const item = readItem(title, kind, box.fields);
		if (item.seed) {
			item.harvest = readHarvest(page, cropNotes(pages.Crops, title));
			const stages = readStages(pages.Crops, title);
			if (stages && item.growth && hasCalendar(pages['Crop Growth Calendars'], title)) item.growth.stages = stages;
		}
		if (kind === 'Fertilizer') item.speedGro = readSpeedGro(title, pages);
		item.source ??= kind === 'Dish' ? 'Cooking' : readSourceSentence(page);
		add(item);
		for (const name of SAME_PAGE[title] ?? []) add({ ...item, id: slug(name), name, page: title });
	}
	readPreserves(pages).forEach(add);
	TOOL_TABLES.flatMap((title) => readToolTable(title, pages[title])).forEach(add);
	readTailoredClothes(pages.Tailoring).forEach(add);

	const all = [...items.values()].sort((a, b) => a.name.localeCompare(b.name));
	for (const item of all) {
		// Such as "Sturgeon Roe": a kind of roe, and not an item with its own page.
		if (item.ingredients?.some(({ item: id }) => !items.has(id))) {
			item.ingredientsNote = item.ingredients.map(({ item: id, count }) => `${capital(id.replaceAll('-', ' '))}${count > 1 ? ` ×${count}` : ''}`).join(', ');
			delete item.ingredients;
		}
		if (!item.source) gaps.add('Items with no source', item.name);
	}
	checkCalendars(all, pages['Crop Growth Calendars'], gaps);
	const outputs = readOutputs(pages);
	joinGoods(all, pages, outputs);
	joinBonuses(all, pages, animals, outputs);
	return all;
}

function itemKind(type: string, page: string): string | null {
	if (type === 'infobox mousehat' && !page.includes('[[Category:Hats]]')) return 'Clothing';
	if (type in KIND_BY_BOX) return KIND_BY_BOX[type];
	if (type !== 'infobox' && type !== 'infobox cooking' && type !== 'infobox clothing') return null;
	const found = KIND_BY_CATEGORY.find(([category]) => page.includes(`[[Category:${category}]]`));
	if (found) return found[1];
	if (type === 'infobox clothing') return 'Clothing';
	if (FORAGE.test(page)) return 'Forage';
	if (/\[\[Category:\w+ fruit\]\]/.test(page)) return 'Fruit';
	if (/\[\[Category:[\w-]+ crops\]\]/i.test(page)) return 'Crop';
	return /\|\s*source\s*=[^\n]*Crafting/.test(page) ? 'Crafted' : 'Item';
}

function readItem(title: string, kind: string, fields: Fields): Item {
	const name = title.replace(/ \(item\)$/, '');
	const priceText = fields.sellprice ?? fields.price ?? fields.value;
	const isHat = kind === 'Hat';
	const sellPrice = isHat ? null : readPrice(priceText);
	const sellNote = sellPrice === null && !isHat ? plain(priceText) : null;
	// The season of a thing that you make, such as a Scarecrow, only says when it is useful. You can make it all year.
	const season = kind === 'Crafted' ? { seasons: null } : readSeasons(fields.season);
	const id = slug(name);
	const source = readSource(kind, fields);
	const seed = seedOf(id, fields.seed ? itemCounts(fields.seed)[0]?.item : undefined);
	return dropEmpty({
		id,
		name,
		kind,
		source,
		seasons: season.seasons,
		seasonNote: season.note,
		sellPrice,
		sellNote: sellNote && sellNote !== 'N/A' ? sellNote : undefined,
		catch: kind === 'Fish' ? { place: plain(fields.location), time: plain(fields.time), weather: plain(fields.weather) } : undefined,
		...readIngredients(fields.ingredients),
		recipe: plain(fields.recipe) ?? undefined,
		growth: readGrowth(plain(fields.growth), seed),
		seed,
		sale: kind === 'Seed' ? readSale(source) : undefined,
		machine: fields.craftingstation ? itemCounts(fields.craftingstation)[0]?.item : undefined,
		machineTime: readTime(plain(fields.crafttime)),
		yields: readYield(fields.produces),
		page: title === name ? undefined : title,
	});
}

/** Each box keeps its sources in other fields. This puts them in one line. */
function readSource(kind: string, fields: Fields): string | null {
	const parts: (string | null)[] = [];
	const shop = (name: string, price: string | undefined) => {
		const text = plain(price);
		if (text && !/^(not sold|n\/a)$/i.test(text)) parts.push(text.includes('(') ? `${name}: ${text}` : `${name} (${/^\d+$/.test(text) ? `${addCommas(text)}g` : text})`);
	};
	const flag = (name: string, value: string | undefined) => {
		if (value?.toLowerCase() === 'y') parts.push(name);
	};

	parts.push(plain(fields.source));
	switch (kind) {
		case 'Seed':
			shop("Pierre's General Store", fields.gPrice);
			shop('JojaMart', fields.jPrice);
			shop('Oasis', fields.oPrice);
			shop('Island Trader', fields.iPrice);
			if (fields.nmday) parts.push(`Night Market (Winter ${fields.nmday})`);
			if (fields.tPrice && !/not sold/i.test(fields.tPrice)) parts.push('Traveling Cart');
			parts.push(plain(fields.otherprice));
			break;
		case 'Furniture':
			shop("Carpenter's Shop", fields.cs);
			flag('Traveling Cart', fields.tc);
			shop('Casino', fields.qi && `${fields.qi} Qi coins`);
			flag('Furniture Catalogue', fields.fc);
			flag('Joja Furniture Catalogue', fields.joja);
			flag('Junimo Catalogue', fields.junimo);
			flag('Wizard Catalogue', fields.wizard);
			flag('Retro Catalogue', fields.retro);
			flag('Trash Catalogue', fields.trash);
			parts.push(plain(fields.os));
			break;
		case 'Artifact':
			if (plain(fields.as) && !/^n\/a$/i.test(fields.as)) parts.push(`Artifact Spots: ${plain(fields.as)}`);
			if (plain(fields.md) && !/^n\/a$/i.test(fields.md)) parts.push(`Monster drops: ${plain(fields.md)}`);
			parts.push(plain(fields.os));
			break;
		case 'Hat':
			if (!fields.source && fields.achievement) parts.push('Abandoned House', `Achievement: ${plain(fields.achievement)}${fields.ad ? ` (${plain(fields.ad)})` : ''}`);
			parts.push(plain(fields.price));
			if (fields.requires) parts.push(`Needs: ${plain(fields.requires)}`);
			break;
		case 'Tool':
			parts.push(plain(fields.soldby), plain(fields.cost));
			break;
		case 'Weapon':
		case 'Ring':
		case 'Footwear':
			shop("Adventurer's Guild", fields.gprice);
			break;
		case 'Fish':
			if (!fields.source) parts.push(plain(fields.location));
			break;
	}
	// A crop grows from its seed, and the box says that in place of a source.
	if (parts.every((part) => !part) && fields.seed) parts.push(`Grow from ${plain(fields.seed)}`);
	return [...new Set(parts.filter((part) => part && part !== 'N/A'))].join(' • ') || null;
}

/** When the box has no source, the page often says it in its first lines. */
function readSourceSentence(page: string): string | null {
	const box = readTemplateEnd(page);
	const intro = plain(page.slice(box).split(/^==/m)[0]) ?? '';
	const sentences = intro.split(/(?<=\.)\s+(?=[A-Z])/);
	return sentences.find((sentence) => /\b(obtained|found|purchased|bought|won|dropped|received|sold|digging)\b/i.test(sentence)) ?? null;
}

/** Where the text after the item box starts. */
function readTemplateEnd(page: string): number {
	const start = page.search(/\{\{\s*infobox/i);
	return start < 0 ? 0 : start + balanced(page, start).length;
}

function readPrice(text: string | undefined): number | null {
	if (!text) return null;
	const quality = findTemplates(text, 'Qualityprice')[0]?.args.at(-1);
	return toNumber(quality ?? plain(text));
}

/** Places that a farm may not have. A season that counts only there goes in the note, not in the list. */
const SPECIAL_PLACE = /ginger island|farm cave|forest farm|beach farm|dangerous mines/i;

function isOnlySpecial(line: string): boolean {
	const places = /\(([^)]*)\)/.exec(line)?.[1].split(/[,•]/) ?? [line];
	return places.every((place) => SPECIAL_PLACE.test(place));
}

/** The seasons that every farm has. The note keeps the rest of what the box says. */
export function readSeasons(source: string | undefined): { seasons: Season[] | null; note?: string } {
	const text = plain(source);
	if (!text) return { seasons: null };
	const lines = (source ?? '').split(/<br\s*\/?\s*>|<\/li>|\n\*/i).map((line) => plain(line) ?? '');
	const everywhere = lines.filter((line) => !isOnlySpecial(line));
	const words = (everywhere.some((line) => findSeasons(line).length > 0) ? everywhere : lines).join(' ');
	const seasons = findSeasons(words);
	const hasDetail = /[^\s,•]/.test(text.replace(/spring|summer|fall|winter|\ball\b|\bany\b/gi, ''));
	return { seasons: seasons.length > 0 ? seasons : null, note: hasDetail ? text : undefined };
}

export function findSeasons(text: string): Season[] {
	if (/\b(all|any)\b/i.test(text)) return [...SEASONS];
	return SEASONS.filter((season) => new RegExp(`\\b${season}\\b`, 'i').test(text));
}

function readIngredients(source: string | undefined): Pick<Item, 'ingredients' | 'ingredientsNote'> {
	if (!source) return {};
	const ingredients = itemCounts(source);
	const rest = plain(source.replace(/\{\{\s*name\s*\|[^{}]*\}\}/gi, ''));
	if (ingredients.length > 0 && !rest) return { ingredients };
	return { ingredientsNote: plain(source) ?? undefined };
}

/** "{{Name|Wood|50}}{{Name|Coal|1}}" as a list. */
export function itemCounts(source: string): ItemCount[] {
	return findTemplates(source, 'Name').map(({ args }) => ({ item: slug(args[0]), count: toNumber(args[1]) ?? 1 }));
}

/** Jelly and Pickles share one page, and it has no box. */
function readPreserves(pages: Pages): Item[] {
	const title = 'Jellies and Pickles';
	const time = /requires ([^.]*?) to produce/.exec(plain(pages[title]) ?? '')?.[1];
	return [
		{ name: 'Jelly', from: 'Any fruit' },
		{ name: 'Pickles', from: 'Any vegetable or foraged item' },
	].map(({ name, from }) =>
		dropEmpty({
			id: slug(name),
			name,
			kind: 'Artisan good',
			source: 'Preserves Jar',
			seasons: null,
			sellPrice: null,
			sellNote: '2 × base price + 50',
			ingredientsNote: from,
			machine: 'preserves-jar',
			machineTime: readTime(time ?? null),
			page: title,
		}),
	);
}

function readToolTable(title: string, page: string | undefined): Item[] {
	if (!page) return [];
	const tools: Item[] = [];
	for (const { source } of findTables(page)) {
		const [header, ...rows] = readTable(source);
		const columns = header?.map((cell) => plain(cell.text)?.toLowerCase() ?? '') ?? [];
		const nameAt = columns.indexOf('name');
		if (nameAt < 0) continue;
		const costAt = columns.findIndex((column) => /cost|price/.test(column));
		const sourceAt = columns.findIndex((column) => /source|location/.test(column));
		const needsAt = columns.findIndex((column) => /ingredients/.test(column));
		for (const row of rows) {
			const name = plain(row[nameAt]?.text);
			if (!name) continue;
			const where = [sourceAt, costAt, needsAt].map((at) => (at < 0 ? null : plain(row[at]?.text))).filter((text) => text && text !== 'N/A');
			tools.push(dropEmpty({ id: slug(name), name, kind: 'Tool', source: where.join(' • ') || null, seasons: null, sellPrice: null, page: title }));
		}
	}
	return tools;
}

/** Clothes from the sewing machine. Many shirts are only called "Shirt", so a search cannot tell them apart. They stay out. */
function readTailoredClothes(page: string | undefined): Item[] {
	if (!page) return [];
	const clothes: Item[] = [];
	for (const { source } of findTables(page)) {
		const [header, ...rows] = readTable(source);
		const columns = header?.map((cell) => plain(cell.text)?.toLowerCase() ?? '') ?? [];
		const nameAt = columns.indexOf('name');
		const recipeAt = columns.findIndex((column) => /recipe|cloth|ingredient|spool/.test(column));
		if (nameAt < 0 || recipeAt < 0) continue;
		for (const row of rows) {
			const name = plain(row[nameAt]?.text);
			const needs = plain(row[recipeAt]?.text);
			if (!name || !needs || /^(shirt|pants|n\/a)$/i.test(name)) continue;
			clothes.push(dropEmpty({ id: slug(name), name, kind: 'Clothing', source: `Sewing machine: Cloth + ${needs}`, seasons: null, sellPrice: null, page: 'Tailoring' }));
		}
	}
	return clothes;
}

function dropEmpty(item: Item): Item {
	return Object.fromEntries(Object.entries(item).filter(([, value]) => value !== undefined)) as Item;
}
