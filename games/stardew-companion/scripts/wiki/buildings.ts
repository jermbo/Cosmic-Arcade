// Reads what each farm building costs, and in which group of the crafting page each recipe is.
import type { Building, Item, ItemCount } from '../../src/core/types.ts';
import type { Pages } from './items.ts';
import { findTables, findTemplates, plain, readTable, section, slug, toNumber } from './wikitext.ts';

/** Robin builds a house upgrade in three days. The page says it in a sentence above the table. */
const HOUSE_DAYS = 3;

export function readBuildings(pages: Pages): Building[] {
	const robin = pages["Carpenter's Shop"];
	const found = [
		...tableRows(section(robin, 'Farm Buildings')).map(([, name, , , cost, , days]) => readBuilding(name, cost, { builder: 'robin', days: Number(/(\d+) days?/.exec(days)?.[1] ?? 0) })),
		...tableRows(section(robin, 'House Upgrades')).map(([, name, , cost]) => readBuilding(name, cost, { builder: 'robin', days: HOUSE_DAYS, page: 'Farmhouse' })),
		...tableRows(section(pages["Wizard's Tower"], 'Buildings')).map(([, name, , cost]) => readBuilding(name, cost, { builder: 'wizard', days: 0 })),
	];
	const ids = new Set(found.map(({ id }) => id));
	return found.map((building) => {
		const before = idBefore(building.id);
		return before && ids.has(before) ? { ...building, upgradeOf: before } : building;
	});
}

function readBuilding(nameCell: string, costCell: string, rest: Pick<Building, 'builder' | 'days' | 'page'>): Building {
	const name = plain(nameCell)!;
	const materials: ItemCount[] = findTemplates(costCell, 'Name').map(({ args: [item, count] }) => ({ item: slug(item), count: Number(count ?? 1) }));
	const page = rest.page ?? /\[\[([^\]|]+)/.exec(nameCell)?.[1];
	return { id: slug(name), name, builder: rest.builder, days: rest.days, price: toNumber(findTemplates(costCell, 'Price')[0]?.args[0]) ?? 0, materials, ...(page && page !== name ? { page } : {}) };
}

/** A Deluxe Barn is made from a Big Barn, and that one from a Barn. */
function idBefore(id: string): string | null {
	const house = /^house-upgrade-(\d)$/.exec(id);
	if (house) return `house-upgrade-${Number(house[1]) - 1}`;
	if (id.startsWith('deluxe-')) return id.replace('deluxe-', 'big-');
	return id.startsWith('big-') ? id.replace('big-', '') : null;
}

/** The rows of the first table, without its head. */
function tableRows(text: string): string[][] {
	const [table] = findTables(text);
	return readTable(table.source).map((cells) => cells.map((cell) => cell.text)).filter(([picture]) => /\[\[File:/.test(picture));
}

/** "[[Bait (item)|Bait]] (5)" is Bait, and "Wild Seeds (Sp) ([[Spring Seeds]])" is Spring Seeds. */
function lastLink(cell: string): string {
	const [, title, shown] = [...cell.matchAll(/\[\[(?!File:)([^\]|]+)(?:\|([^\]]+))?\]\]/g)].at(-1) ?? [];
	return shown ?? title ?? '';
}

/** The heading that a recipe stands under, such as "Sprinklers". A ring's own page does not say how you learn it, so that comes from here too. */
export function addCraftGroups(items: Item[], pages: Pages): Item[] {
	const page = pages.Crafting;
	const found = new Map<string, { craft: string; recipe?: string }>();
	for (const [, craft] of page.matchAll(/^==\s*([^=]+?)\s*==$/gm)) {
		for (const { source } of findTables(section(page, craft))) {
			const [head, ...rows] = readTable(source);
			const recipeAt = head.findIndex(({ text }) => text === 'Recipe Source');
			for (const row of rows) found.set(slug(lastLink(row[1]?.text ?? '')), { craft, recipe: plain(row[recipeAt]?.text) ?? undefined });
		}
	}
	return items.map((item) => {
		const line = found.get(item.id);
		return line ? { ...item, craft: line.craft, recipe: item.recipe ?? line.recipe } : item;
	});
}
