// Checks something off on a farm, with the sound and the small party that go with it.
import { bundleProgress, farmProgress, isChecked, jojaProgress, toggleJoja, toggleTask } from '../core/farm.ts';
import type { Farm } from '../core/farm.ts';
import type { Bundle } from '../core/types.ts';
import { burst, stamp } from '../motion/burst.ts';
import { play } from '../sound/player.ts';
import { store } from '../state/save.svelte.ts';

const SMALL_PARTY = 7;
const BIG_PARTY = 26;

type Step = { isOn: boolean; isPartDone: boolean; isAllDone: boolean };

export function checkTask(farm: Farm, bundle: Bundle, key: string, box: Element) {
	const next = toggleTask(farm, bundle.id, key);
	store.updateFarm(next);
	const isNewlyDone = bundleProgress(next, bundle).isComplete && !bundleProgress(farm, bundle).isComplete;
	celebrate(box, { isOn: isChecked(next, bundle.id, key), isPartDone: isNewlyDone, isAllDone: isNewlyDone && farmProgress(next).isComplete });
}

export function checkProject(farm: Farm, project: string, box: Element) {
	const next = toggleJoja(farm, project);
	store.updateFarm(next);
	const isOn = next.jojaDone.includes(project);
	celebrate(box, { isOn, isPartDone: false, isAllDone: isOn && jojaProgress(next).isComplete });
}

function celebrate(box: Element, { isOn, isPartDone, isAllDone }: Step) {
	if (!isOn) return play('uncheck');
	const isBig = isPartDone || isAllDone;
	play(isAllDone ? 'farm' : isPartDone ? 'bundle' : 'check');
	stamp(box);
	burst(box, isBig ? BIG_PARTY : SMALL_PARTY);
}
