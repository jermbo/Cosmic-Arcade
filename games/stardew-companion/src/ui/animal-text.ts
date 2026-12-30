// The words about a farm animal.
import { eggOf } from '../core/animals.ts';
import type { Animal } from '../core/types.ts';
import { goldText } from './season/plan-text.ts';

/** "1,500g at Marnie's". An animal that she does not sell comes out of an egg. */
export function costText(animal: Animal): string {
	return animal.price === null ? `Hatches from a ${eggOf(animal)?.name}` : `${goldText(animal.price)} at Marnie's`;
}

/** "Every day" or "Every 2 days". */
export const givesText = ({ givesEvery }: Animal): string => (givesEvery === 1 ? 'Every day' : `Every ${givesEvery} days`);

export const grownText = ({ grownAfter }: Animal): string => (grownAfter === 0 ? 'Born grown up' : `Grown up after ${grownAfter} days`);

/** An animal of a Barn can live in a Big Barn too. Nothing is better than a Deluxe Barn. */
export const isTopBuilding = ({ building }: Animal): boolean => building.startsWith('Deluxe');

export const homeText = (animal: Animal): string => `Lives in a ${animal.building}${isTopBuilding(animal) ? '' : ' or better'}`;

/** "a Cow" or "an Ostrich". */
export const withArticle = (name: string): string => `${/^[AEIOU]/.test(name) ? 'an' : 'a'} ${name}`;
