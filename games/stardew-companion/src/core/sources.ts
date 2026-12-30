// Turns the text of a source into parts that can be links: "Geode, Omni Geode" has two.
import { animals } from './animals.ts';
import { items } from './data.ts';
import type { Animal, Item } from './types.ts';

export type SourcePart = { text: string; item?: Item; animal?: Animal };

const itemByName = new Map(items.map((item) => [item.name, item]));
const animalByName = new Map(animals.flatMap((animal) => [[animal.name, animal] as const, [`${animal.name}s`, animal] as const]));

/** The parts put together are the text again. A place, such as "The Mines", has no page here and stays plain text. */
export function readSourceParts(source: string): SourcePart[] {
	return source.split(/(, | • | or )/).flatMap((text) => {
		const [, name, rest] = /^(.+?)( \(.*)?$/.exec(text) ?? [text, text, undefined];
		const [item, animal] = [itemByName.get(name), animalByName.get(name)];
		if (!item && !animal) return [{ text }];
		return [animal ? { text: name, animal } : { text: name, item }, ...(rest ? [{ text: rest }] : [])];
	});
}
