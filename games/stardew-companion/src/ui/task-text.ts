import type { Task } from '../core/farm.ts';
import type { Bundle } from '../core/types.ts';

/** "×5, gold quality". Empty for one item of any quality. */
export function taskAmount(task: Task): string {
	const parts = [task.count > 1 ? `×${task.count}` : '', task.quality ? `${task.quality} quality${task.quality === 'iridium' ? '' : ' or better'}` : ''];
	return parts.filter((part) => part).join(', ');
}

/** "Spring Crops Bundle". The Missing Bundle has the word in its name. */
export function bundleTitle(bundle: Bundle): string {
	return bundle.name.endsWith('Bundle') ? bundle.name : `${bundle.name} Bundle`;
}
