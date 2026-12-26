import type { Item } from '../../core/types.ts';

/** "Ocean, 4pm – 2am" */
export function fishText({ catch: found }: Item): string {
	const time = found?.time === 'Any' ? 'any time' : found?.time;
	return [found?.place, time].filter((part) => part).join(', ');
}
