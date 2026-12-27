// Checks something off on a farm: the save first, then what you see, hear and feel.
import { bundleProgress, farmProgress, isChecked, jojaProgress, PAID, toggleJoja, toggleTask } from '../core/farm.ts';
import type { Farm } from '../core/farm.ts';
import type { Bundle } from '../core/types.ts';
import { FLIGHT, gulp, hop, stamp, stampTag, turnIntoStar } from '../motion/check-moves.ts';
import { burst } from '../motion/particles.ts';
import { cue } from '../sound/cues.ts';
import { store } from '../state/save.svelte.ts';
import { knock } from './haptics.ts';

const SPLASH = 7;
const PARTY = 42;

export function checkTask(farm: Farm, bundle: Bundle, key: string, box: Element) {
	const card = box.closest<HTMLElement>('.bundle');
	const icon = () => card?.querySelector('.bundle__toggle > .pixel-icon') ?? null;
	const bag = icon();
	const target = bag && isBelowTheBar(bag) ? bag : document.querySelector('.top-bar .pixel-icon')!;
	const picture = box.closest('.check-row')?.querySelector('.task__picture') ?? document.querySelector('.item__slot');

	const before = bundleProgress(farm, bundle);
	// The bag must be copied before the save changes it into a star.
	const next = toggleTask(farm, bundle.id, key);
	const after = bundleProgress(next, bundle);
	const isNewlyDone = after.isComplete && !before.isComplete;
	if (isNewlyDone && target === bag) turnIntoStar(bag, icon);
	store.updateFarm(next);

	if (!isChecked(next, bundle.id, key)) {
		cue.uncheck();
		if (picture) hop(picture, target, true);
		gulp(target, 0);
		return;
	}

	stamp(box);
	knock(isNewlyDone ? 'done' : 'check');
	if (key === PAID) {
		cue.pay();
		return burst(box, PARTY, 120);
	}
	if (picture) hop(picture, target);
	if (!isNewlyDone) {
		cue.check(bundle.room, after.done, after.needed);
		gulp(target);
		return burst(target, SPLASH, FLIGHT);
	}
	if (farmProgress(next).isComplete) cue.farmDone();
	else cue.bundleDone(bundle.room);
	requestAnimationFrame(() => {
		const tag = card?.querySelector('.tag--done');
		if (tag) stampTag(tag);
	});
	burst(target, PARTY, FLIGHT + 180);
}

export function checkProject(farm: Farm, project: string, box: Element) {
	const next = toggleJoja(farm, project);
	store.updateFarm(next);
	if (!next.jojaDone.includes(project)) return cue.uncheck();
	const isAllDone = jojaProgress(next).isComplete;
	stamp(box);
	knock(isAllDone ? 'done' : 'check');
	burst(box, isAllDone ? PARTY : SPLASH * 2, 90);
	if (isAllDone) cue.farmDone();
	else cue.pay();
}

function isBelowTheBar(element: Element): boolean {
	const page = document.querySelector('.app__main')!.getBoundingClientRect();
	const { top, bottom } = element.getBoundingClientRect();
	return top >= page.top - 4 && bottom <= page.bottom;
}
