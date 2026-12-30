import { bundleProgress, filterTasks } from '../core/farm.ts';
import type { Farm, TaskFilter } from '../core/farm.ts';
import type { Bundle } from '../core/types.ts';
import { hasWords } from '../core/words.ts';

/** True when a bundle has something to show with this filter. A Vault bundle only needs gold, so any season is fine. */
export function hasTasksFor(farm: Farm, bundle: Bundle, filter: TaskFilter): boolean {
	if (bundle.gold) return hasWords(filter.words ?? '', bundle.name) && (!filter.stillNeeded || !bundleProgress(farm, bundle).isComplete);
	return filterTasks(farm, bundle, filter).length > 0;
}
