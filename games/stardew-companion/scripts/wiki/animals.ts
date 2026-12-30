// Reads the farm animals: what they cost, where they live, and what they give.
import type { Animal, ItemId } from '../../src/core/types.ts';
import type { Pages } from './items.ts';
import { findTemplates, plain, readInfobox, slug, toNumber } from './wikitext.ts';

export function readAnimals(pages: Pages): Animal[] {
	return Object.entries(pages)
		.flatMap(([name, page]) => {
			const box = readInfobox(page);
			return box?.type === 'infobox animal' ? [readAnimal(name, page, box.fields)] : [];
		})
		.sort((a, b) => a.name.localeCompare(b.name));
}

function readAnimal(name: string, page: string, fields: Record<string, string>): Animal {
	const hatchesFrom = /hatched by placing an? \[\[([^\]|]+)\]\]/.exec(page)?.[1];
	return {
		id: slug(name),
		name,
		price: toNumber(plain(fields.buyprice)),
		...(hatchesFrom ? { hatchesFrom: slug(hatchesFrom) } : {}),
		building: namesIn(fields.building)[0],
		grownAfter: Number(/mature after (\d+) nights/.exec(page)?.[1] ?? 0),
		givesEvery: readDays(page),
		gives: namesIn(fields.produce).map(slug),
		needsFriendship: readNeedsFriendship(page),
	};
}

const namesIn = (text: string | undefined): string[] => findTemplates(text ?? '', 'Name').map(({ args }) => args[0]);

/** "produces [[Goat Milk]] every 2 days", or "every day". */
export function readDays(page: string): number {
	const [, count] = /(?:produces|grows in) [^.]*?every (?:(\d+) )?days?/.exec(page) ?? [];
	return Number(count ?? 1);
}

/** "Once sufficient friendship and happiness is reached, they will produce [[Large Milk]]." */
export function readNeedsFriendship(page: string): ItemId[] {
	const sentence = /Once sufficient \[\[[^\]]+\]\] and happiness (?:is|are) reached, ([^.]*)/.exec(page)?.[1] ?? '';
	const better = sentence.split(' instead of ')[0];
	return [...better.matchAll(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g)].map(([, title, shown]) => slug(shown ?? title));
}
