// Finds items, animals, buildings, villagers and bundles by name. Small typing mistakes are fine.
import { animals } from './animals.ts';
import { buildings } from './buildings.ts';
import { pageItemOf, seedOf } from './crops.ts';
import { bundleData, fansOf, items, villagers } from './data.ts';
import { farmBundles, needsFor } from './farm.ts';
import type { Farm } from './farm.ts';
import { simplify } from './words.ts';
import type { Animal, Building, Bundle, Item, Villager } from './types.ts';

export type Result = { type: 'item'; item: Item } | { type: 'animal'; animal: Animal } | { type: 'building'; building: Building } | { type: 'villager'; villager: Villager } | { type: 'bundle'; bundle: Bundle };

const MAX_RESULTS = 40;
/** A typing mistake is allowed from this many letters. */
const FUZZY_FROM = 4;

/** `weight` puts useful results first. Lower is better. */
type Entry = { name: string; words: string[]; weight: number; result: Result };

/** A crop is found by the name of its seed too. The seed has no result of its own, because the two share one page. */
const itemEntries = items.filter((item) => pageItemOf(item) === item).flatMap((item) => {
	const seed = seedOf(item);
	const names = seed && seed !== item ? [item.name, seed.name] : [item.name];
	return names.map((name) => entry(name, { type: 'item', item }));
});
const animalEntries = animals.map((animal) => entry(animal.name, { type: 'animal', animal }));
const buildingEntries = buildings.map((building) => entry(building.name, { type: 'building', building }));
const villagerEntries = villagers.map((villager) => entry(villager.name, { type: 'villager', villager }));

export function search(query: string, farm: Farm | null): Result[] {
	const wanted = simplify(query);
	if (!wanted) return [];
	const bundles = farm?.route === 'joja' ? [] : [...(farm ? farmBundles(farm) : bundleData.standard), bundleData.missing];
	const entries = [...villagerEntries, ...animalEntries, ...buildingEntries, ...itemEntries, ...bundles.map((bundle) => entry(`${bundle.name} Bundle`, { type: 'bundle', bundle }))];

	const exact = rank(entries, (candidate) => scoreText(candidate, wanted));
	if (exact.length > 0 || wanted.length < FUZZY_FROM) return exact;
	return rank(entries, (candidate) => scoreFuzzy(candidate, wanted));
}

function entry(name: string, result: Result): Entry {
	const simple = simplify(name);
	return { name: simple, words: simple.split(' '), weight: weightOf(result), result };
}

/** Lower is better. null: no match. A crop that both of its names find is there once, at its best place. */
function rank(entries: Entry[], score: (candidate: Entry) => number | null): Result[] {
	const found = entries
		.flatMap((candidate) => {
			const points = score(candidate);
			return points === null ? [] : [{ candidate, points: points + candidate.weight }];
		})
		.sort((a, b) => a.points - b.points || a.candidate.name.length - b.candidate.name.length || a.candidate.name.localeCompare(b.candidate.name))
		.map(({ candidate }) => candidate.result);
	const isFirst = (result: Result, at: number) => result.type !== 'item' || found.findIndex((other) => other.type === 'item' && other.item === result.item) === at;
	return found.filter(isFirst).slice(0, MAX_RESULTS);
}

function scoreText({ name, words }: Entry, wanted: string): number | null {
	if (name === wanted) return 0;
	if (name.startsWith(wanted)) return 10;
	const parts = wanted.split(' ');
	if (parts.every((part) => words.some((word) => word.startsWith(part)))) return 20;
	return name.includes(wanted) ? 30 : null;
}

/** One wrong, missing or extra letter for each four typed. */
function scoreFuzzy({ name, words }: Entry, wanted: string): number | null {
	const allowed = Math.floor(wanted.length / FUZZY_FROM);
	const starts = [name, ...words].map((text) => distance(text.slice(0, wanted.length), wanted));
	const best = Math.min(...starts, distance(name, wanted));
	return best <= allowed ? 40 + best : null;
}

/** Items that answer a question come first. A chair that nobody asks about comes last. */
function weightOf(result: Result): number {
	if (result.type !== 'item') return -2;
	const fans = fansOf(result.item.id);
	const isUseful = fans.universal || fans.loves.length > 0 || needsFor(null, result.item.id).length > 0;
	const isDecor = ['Furniture', 'Clothing', 'Hat'].includes(result.item.kind);
	return isUseful ? 0 : isDecor ? 6 : 3;
}

/** How many letters to change to turn one word into the other. */
function distance(a: string, b: string): number {
	let row = Array.from({ length: b.length + 1 }, (_, at) => at);
	for (let i = 1; i <= a.length; i++) {
		const next = [i];
		for (let j = 1; j <= b.length; j++) {
			next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
		}
		row = next;
	}
	return row[b.length];
}
