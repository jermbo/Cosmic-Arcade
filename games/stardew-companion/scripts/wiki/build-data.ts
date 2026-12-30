// Turns the saved wiki pages into the JSON files in src/data, and writes DATA_GAPS.md.
// Run: see "Update the game data" in the README.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { ItemId } from '../../src/core/types.ts';
import { readAnimals } from './animals.ts';
import { addCraftGroups, readBuildings } from './buildings.ts';
import { readBundles } from './bundles.ts';
import { readFestivals, readJoja } from './calendar.ts';
import { newGaps } from './gaps.ts';
import { readItems } from './items.ts';
import type { Pages } from './items.ts';
import { readGiftTable, readVillagers } from './villagers.ts';
import { slug } from './wikitext.ts';

const [pagesFile, outFolder = join(import.meta.dirname, '../..')] = process.argv.slice(2);
if (!pagesFile) throw new Error('Run: node build-data.ts <pages.json> [the folder of the app]');

const { readOn, pages } = JSON.parse(readFileSync(pagesFile, 'utf8')) as { readOn: string; pages: Pages };
const gaps = newGaps();

const animals = readAnimals(pages);
const items = addCraftGroups(readItems(pages, animals, gaps), pages);
const buildings = readBuildings(pages);
const itemPages = new Map<string, ItemId[]>();
for (const item of items) {
	const page = item.page ?? item.name;
	itemPages.set(page, [...(itemPages.get(page) ?? []), item.id]);
}
const { villagers, universal } = readVillagers(pages, itemPages, gaps);
const bundles = readBundles(pages, gaps);
const festivals = readFestivals(pages, gaps);
const joja = readJoja(pages);

checkVillagerPages();

const dataFolder = join(outFolder, 'src/data');
mkdirSync(dataFolder, { recursive: true });
const files = { items, animals, buildings, villagers, 'universal-gifts': universal, bundles, festivals, joja, about: { readOn, source: 'https://stardewvalleywiki.com' } };
for (const [name, content] of Object.entries(files)) writeFileSync(join(dataFolder, `${name}.json`), toJson(content));
writeFileSync(join(outFolder, 'DATA_GAPS.md'), gaps.toMarkdown(readOn));
console.log(`${items.length} items, ${animals.length} animals, ${buildings.length} buildings, ${villagers.length} villagers, ${bundles.standard.length} standard and ${bundles.remixed.bundles.length} remixed bundles, ${festivals.length} festivals.`);

/** The wiki lists each gift twice: on the item page and on the villager page. This notes where they differ. */
function checkVillagerPages() {
	for (const villager of villagers) {
		const excluded = new Set(villager.exceptions);
		const loved = new Set([...villager.loves, ...universal.loves.filter((id) => !excluded.has(id))]);
		const liked = new Set([...villager.likes, ...universal.likes.filter((id) => !excluded.has(id))]);
		for (const name of readGiftTable(pages[villager.name], 'Love')) {
			if (!loved.has(slug(name))) gaps.add('Gifts where two wiki pages differ', `${villager.name}'s page says they love ${name}. The page of the item does not.`);
		}
		for (const name of readGiftTable(pages[villager.name], 'Like')) {
			if (!liked.has(slug(name)) && !loved.has(slug(name))) gaps.add('Gifts where two wiki pages differ', `${villager.name}'s page says they like ${name}. The page of the item does not.`);
		}
	}
}

/** One entry on each line, so a change after a game update is easy to read in git. */
function toJson(content: unknown): string {
	if (!Array.isArray(content)) return `${JSON.stringify(content, null, '\t')}\n`;
	return `[\n${content.map((entry) => `\t${JSON.stringify(entry)}`).join(',\n')}\n]\n`;
}
