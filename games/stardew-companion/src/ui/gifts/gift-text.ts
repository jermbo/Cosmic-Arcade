// Says in a few words how to get a gift.
import type { Gift, GiftWay } from '../../core/gifts.ts';
import { itemById } from '../../core/data.ts';
import type { Item } from '../../core/types.ts';
import { fishText } from '../season/fish-text.ts';

/** The first places of a long source, without the chances. */
const shortSource = ({ source }: Item) => (source ?? '').replace(/\s*\([^)]*\)/g, '').split(/, | • /).slice(0, 2).join(', ');

const capital = (words: string) => words.charAt(0).toUpperCase() + words.slice(1);
const machineOf = ({ machine }: Item) => (machine ? itemById.get(machine)?.name : undefined);
/** "a Keg", "an Oil Maker" */
const withArticle = (name: string) => `${/^[AEIOU]/.test(name) ? 'an' : 'a'} ${name}`;

const WORDS: Record<GiftWay, (gift: Gift) => string> = {
	buy: ({ item }) => (/The Saloon/.test(item.source!) ? 'Buy it at the Saloon' : 'Buy it at the Ice Cream Stand'),
	'pick-up': () => 'Grows wild. Pick it up outside',
	grow: ({ days, plantBy }) => (plantBy ? `Grow it: plant by day ${plantBy}` : `Grow it in ${days} days`),
	catch: ({ item }) => `Catch it: ${fishText(item)}`,
	'crab-pot': ({ item }) => `Crab pot in ${/Fresh/.test(item.source!) ? 'fresh water' : 'the sea'}`,
	mine: () => 'Find it in the Mines',
	'deep-mine': () => 'Find it deep in the Mines',
	make: ({ item }) => `Make it in ${withArticle(machineOf(item) ?? 'machine')}`,
	animal: ({ item }) => `From a farm animal: ${shortSource(item)}`,
	tree: ({ item }) => `From ${withArticle(item.source!)}`,
	desert: ({ item }) => (item.kind === 'Fish' ? 'Catch it in the desert' : 'Find it in the desert'),
	geode: ({ item }) => `Inside ${withArticle(shortSource(item).split(', ')[0])}`,
	cook: () => 'Cook it in your kitchen',
	'far-fish': ({ item }) => `Catch it: ${fishText(item)}`,
	'too-slow': ({ days }) => `Needs ${days} days to grow`,
	'other-season': ({ item }) => `Only in ${item.seasons!.join(' and ')}`,
	book: ({ item }) => (/Marnie/.test(item.source!) ? "Buy it at Marnie's Ranch, from year 2" : `A book: ${shortSource(item)}`),
	rare: ({ item }) => `Rare: ${shortSource(item)}`,
};

export const giftText = (gift: Gift): string => capital(WORDS[gift.way](gift));
