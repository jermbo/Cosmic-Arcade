// Reads the numbers of a crop from the words of the wiki.
import type { Growth, Harvest, ItemId, SeedSale, SeedShop } from '../../src/core/types.ts';
import { slug } from './wikitext.ts';

/** The wiki gives Grape the seed that it grows wild from. This is the one that you plant. */
const PLANTED_FROM: Record<string, ItemId> = { grape: 'grape-starter' };

export function seedOf(id: ItemId, wikiSeed: ItemId | undefined): ItemId | undefined {
	return PLANTED_FROM[id] ?? wikiSeed;
}

/** "8 days (6 when irrigated)". A crop with two seeds has a time for each: "7 days (Summer Seeds), 10 days (Grape Starter)". */
export function readGrowth(text: string | null, seed: ItemId | undefined): Growth | undefined {
	if (!text) return undefined;
	const own = text.split(', ').find((part) => seed && slug(part).includes(seed)) ?? text;
	const days = /^(\d+) days/i.exec(own)?.[1];
	const irrigated = /\((\d+) when irrigated\)/i.exec(own)?.[1];
	return { days: days ? Number(days) : null, ...(irrigated ? { irrigatedDays: Number(irrigated) } : {}) };
}

const SHOPS: Record<string, SeedShop> = { "Pierre's General Store": 'pierre', Oasis: 'oasis', 'Egg Festival': 'egg-festival' };
const SALE = /(Pierre's General Store|Oasis|Egg Festival)[: (]+([\d,]+)g(?: \(Year (\d)\+\))?/;

/** The shop that sells the seed for gold. JojaMart is dearer, and the Traveling Cart has another price each time. */
export function readSale(source: string | null): SeedSale | undefined {
	const [, shop, price, year] = SALE.exec(source ?? '') ?? [];
	if (!shop) return undefined;
	return { shop: SHOPS[shop], price: Number(price.replaceAll(',', '')), ...(year ? { fromYear: Number(year) } : {}) };
}

const NUMBER_WORDS: Record<string, number> = { one: 1, two: 2, three: 3, four: 4 };
const toNumber = (text: string) => NUMBER_WORDS[text.toLowerCase()] ?? Number(text);
const NUMBER = '(\\d+|one|two|three|four)';

/** "Produces 4-7", "giving either one or two". Not "will also produce 0-2 Sunflower Seeds", because that is not the crop. */
const COUNT = new RegExp(`(?<!also )\\b(?:gives?|giving|yields?|produces?) (?:at least |either )?${NUMBER}(?:(?:-| or )${NUMBER})?\\b`, 'i');

/** What the page "Crops" has for one crop, up to the next heading. */
export function cropSection(cropsPage: string, name: string): string {
	const heading = new RegExp(`^===[^\\n]*\\[\\[${name}\\]\\]\\s*===[^\\n]*$`, 'm').exec(cropsPage);
	if (!heading) return '';
	return cropsPage.slice(heading.index + heading[0].length).split(/^==/m)[0];
}

/** What it says above the table. */
export const cropNotes = (cropsPage: string, name: string): string => cropSection(cropsPage, name).split('{|')[0];

/** The wiki says a number only when it is not always one: "Sell Price per Harvest is normally the same as the Sell Price of one crop". */
export function readHarvest(page: string, notes: string): Harvest {
	const sentences = withoutNotes(page).match(/When harvested, [^\n]*/g) ?? [];
	const text = [withoutNotes(notes), ...sentences].join('\n');
	const [, min = '1', max] = COUNT.exec(text) ?? [];
	const extraChance = readExtraChance(text);
	const regrowDays = /Regrowth: (\d+) days?/i.exec(page)?.[1];
	return {
		min: toNumber(min),
		...(max ? { max: toNumber(max) } : {}),
		...(extraChance ? { extraChance } : {}),
		...(regrowDays ? { regrowDays: Number(regrowDays) } : {}),
	};
}

/** Most crops have "a 2% chance for more". Potato has "on average, 0.25 extra", which is what a chance of 20%, again and again, comes to. */
function readExtraChance(text: string): number | undefined {
	const percent = /([\d.]+)% (?:chance )?(?:for|of) /.exec(text)?.[1];
	if (percent) return Number(percent) / 100;
	const average = Number(/on average, ([\d.]+) extra/.exec(text)?.[1] ?? 0);
	return average ? average / (1 + average) : undefined;
}

const withoutNotes = (text: string) => text.replace(/<ref[^>]*\/>/g, '').replace(/<ref[\s\S]*?<\/ref>/g, '');
