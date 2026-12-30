// A farm and its bundle progress. These functions change nothing: each gives back a new farm.
import { bundleData, itemById, isInSeason, joja } from './data.ts';
import { push } from './groups.ts';
import { hasWords } from './words.ts';
import type { Bundle, BundleId, BundleItem, Item, ItemId, RemixSlot, Season } from './types.ts';

export type Route = 'community' | 'joja';
export type BundleSet = 'standard' | 'remixed';

export type Farm = {
	id: string;
	name: string;
	route: Route;
	bundleSet: BundleSet;
	/** Only for a remixed farm: the bundles that it has, and the items that each random bundle shows. */
	remix: { bundles: BundleId[]; items: Record<BundleId, string[]> };
	/** The checked items of each bundle, by the key of the item. */
	done: Record<BundleId, string[]>;
	/** The Joja projects that are paid. */
	jojaDone: string[];
};

/** One item to check off. */
export type Task = BundleItem & {
	/** The item ID. A second row of the same item gets "#2", because Construction needs Wood twice. */
	key: string;
	/** Tasks with the same number are a choice: a remixed farm shows one of them. */
	choice: number;
};

/** The key of the one thing to check in a Vault bundle. */
export const PAID = 'paid';
export const JOJA_MEMBERSHIP = 'membership';

const remixedById = new Map(bundleData.remixed.bundles.map((bundle) => [bundle.id, bundle]));

export function newFarm(name: string, route: Route, bundleSet: BundleSet): Farm {
	return { id: newId(), name, route, bundleSet, remix: { bundles: [], items: {} }, done: {}, jojaDone: [] };
}

/** crypto.randomUUID is missing on a plain http address, such as a phone on the dev server. */
function newId(): string {
	return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

const tasksByBundle = new Map<Bundle, Task[]>();

/** Every item a bundle can ask for. The list is made once, because bundles never change. */
export function allTasks(bundle: Bundle): Task[] {
	const known = tasksByBundle.get(bundle);
	if (known) return known;
	const tasks = listTasks(bundle);
	tasksByBundle.set(bundle, tasks);
	return tasks;
}

function listTasks(bundle: Bundle): Task[] {
	const seen = new Map<ItemId, number>();
	return bundle.rows.flatMap((row, choice) =>
		row.map((item) => {
			const nth = (seen.get(item.item) ?? 0) + 1;
			seen.set(item.item, nth);
			return { ...item, choice, key: nth === 1 ? item.item : `${item.item}#${nth}` };
		}),
	);
}

/** How many items a random bundle shows on a farm. */
export function shownCount(bundle: Bundle): number {
	return bundle.shown ?? bundle.rows.length;
}

/** True when two remixed farms can have other items in this bundle. */
export function hasRandomItems(bundle: Bundle): boolean {
	return shownCount(bundle) < allTasks(bundle).length;
}

/** The items this farm shows. Until the player picks them, that is every item it can have. */
export function farmTasks(farm: Farm, bundle: Bundle): Task[] {
	const tasks = allTasks(bundle);
	const picked = farm.remix.items[bundle.id] ?? [];
	if (farm.bundleSet !== 'remixed' || !hasRandomItems(bundle) || picked.length < shownCount(bundle)) return tasks;
	return tasks.filter((task) => picked.includes(task.key));
}

export function farmBundles(farm: Farm): Bundle[] {
	if (farm.bundleSet === 'standard') return bundleData.standard;
	return bundleData.remixed.slots.flatMap((slot) => pickedInSlot(farm, slot));
}

/** The bundles a farm has in one place. A place with no choice needs no pick. */
export function pickedInSlot(farm: Farm, slot: RemixSlot): Bundle[] {
	const isFixed = slot.bundles.length === slot.count;
	return slot.bundles.filter((id) => isFixed || farm.remix.bundles.includes(id)).flatMap((id) => remixedById.get(id) ?? []);
}

/** How many bundles of a room the player still has to pick for a remixed farm. */
export function unpickedCount(farm: Farm, room?: string): number {
	if (farm.bundleSet === 'standard') return 0;
	const slots = bundleData.remixed.slots.filter((slot) => !room || slot.room === room);
	return slots.reduce((sum, slot) => sum + slot.count - pickedInSlot(farm, slot).length, 0);
}

export function isChecked(farm: Farm, bundleId: BundleId, key: string): boolean {
	return farm.done[bundleId]?.includes(key) ?? false;
}

export type Progress = { done: number; needed: number; isComplete: boolean };

export function bundleProgress(farm: Farm, bundle: Bundle): Progress {
	const needed = bundle.gold ? 1 : bundle.pick;
	const done = Math.min(countChecked(farm, bundle), needed);
	return { done, needed, isComplete: done >= needed };
}

/** Only what the farm shows counts. A remixed farm can hold the check of an item that the player swapped for another one. */
function countChecked(farm: Farm, bundle: Bundle): number {
	if (bundle.gold) return isChecked(farm, bundle.id, PAID) ? 1 : 0;
	return farm.done[bundle.id] ? farmTasks(farm, bundle).filter((task) => isChecked(farm, bundle.id, task.key)).length : 0;
}

/** Finished bundles out of all 30. A bundle that is not picked yet counts as not finished. */
export function farmProgress(farm: Farm): Progress {
	const bundles = farmBundles(farm);
	const done = bundles.filter((bundle) => bundleProgress(farm, bundle).isComplete).length;
	const needed = bundles.length + unpickedCount(farm);
	return { done, needed, isComplete: done >= needed };
}

export function jojaProgress(farm: Farm): Progress & { goldLeft: number } {
	const all = [{ id: JOJA_MEMBERSHIP, price: joja.membership }, ...joja.projects];
	const left = all.filter((project) => !farm.jojaDone.includes(project.id));
	return { done: all.length - left.length, needed: all.length, isComplete: left.length === 0, goldLeft: left.reduce((sum, project) => sum + project.price, 0) };
}

export type Need = { bundle: Bundle; task: Task; isDone: boolean; isComplete: boolean };

type NeedsByItem = Map<ItemId, Need[]>;

/** Made once for each farm. Every change makes a new farm, so a list in here is never out of date. */
const needsByFarm = new WeakMap<Farm, NeedsByItem>();
const standardNeeds = listNeeds(null);

/** Where a farm needs an item. With no farm, this is the standard Community Center. */
export function needsFor(farm: Farm | null, id: ItemId): Need[] {
	return allNeeds(farm).get(id) ?? [];
}

function allNeeds(farm: Farm | null): NeedsByItem {
	if (!farm) return standardNeeds;
	const known = needsByFarm.get(farm);
	if (known) return known;
	const needs = listNeeds(farm);
	needsByFarm.set(farm, needs);
	return needs;
}

function listNeeds(farm: Farm | null): NeedsByItem {
	const needs: NeedsByItem = new Map();
	if (farm?.route === 'joja') return needs;
	for (const bundle of [...(farm ? farmBundles(farm) : bundleData.standard), bundleData.missing]) {
		const isComplete = farm ? bundleProgress(farm, bundle).isComplete : false;
		for (const task of farm ? farmTasks(farm, bundle) : allTasks(bundle)) {
			const isDone = farm ? isChecked(farm, bundle.id, task.key) : false;
			push(needs, task.item, { bundle, task, isDone, isComplete });
		}
	}
	return needs;
}

/** True while checking this item would bring the bundle closer to its end. */
export function isOpen(need: Need): boolean {
	return !need.isDone && !need.isComplete;
}

/** `words` finds a bundle by its name, or the items in it. */
export type TaskFilter = { stillNeeded: boolean; season: Season | null; words?: string };

export function filterTasks(farm: Farm, bundle: Bundle, filter: TaskFilter): Task[] {
	const { isComplete } = bundleProgress(farm, bundle);
	const words = filter.words && !hasWords(filter.words, bundle.name) ? filter.words : '';
	return farmTasks(farm, bundle).filter((task) => {
		const item = itemById.get(task.item) as Item;
		if (filter.stillNeeded && (isComplete || isChecked(farm, bundle.id, task.key))) return false;
		if (!hasWords(words, item.name)) return false;
		return !filter.season || isInSeason(item, filter.season);
	});
}

export function toggleTask(farm: Farm, bundleId: BundleId, key: string): Farm {
	return { ...farm, done: { ...farm.done, [bundleId]: toggle(farm.done[bundleId] ?? [], key) } };
}

export function toggleJoja(farm: Farm, id: string): Farm {
	return { ...farm, jojaDone: toggle(farm.jojaDone, id) };
}

/** Picks or drops a bundle in its place. In a place for one bundle, a new pick takes the place of the old one. */
export function toggleRemixBundle(farm: Farm, slot: RemixSlot, id: BundleId): Farm {
	const picked = farm.remix.bundles;
	if (picked.includes(id)) return withRemix(farm, { bundles: picked.filter((other) => other !== id) });
	const others = slot.count === 1 ? picked.filter((other) => !slot.bundles.includes(other)) : picked;
	if (others.filter((other) => slot.bundles.includes(other)).length >= slot.count) return farm;
	return withRemix(farm, { bundles: [...others, id] });
}

/** Picks or drops one item of a random bundle. An item that was a choice takes the place of the other one. */
export function toggleRemixItem(farm: Farm, bundle: Bundle, key: string): Farm {
	const picked = farm.remix.items[bundle.id] ?? [];
	const tasks = allTasks(bundle);
	const choice = tasks.find((task) => task.key === key)?.choice;
	const sameChoice = tasks.filter((task) => task.choice === choice).map((task) => task.key);
	const others = picked.filter((other) => !sameChoice.includes(other));
	const next = picked.includes(key) ? others : [...others, key];
	if (next.length > shownCount(bundle)) return farm;
	return withRemix(farm, { items: { ...farm.remix.items, [bundle.id]: next } });
}

function withRemix(farm: Farm, change: Partial<Farm['remix']>): Farm {
	return { ...farm, remix: { ...farm.remix, ...change } };
}

function toggle(list: string[], entry: string): string[] {
	return list.includes(entry) ? list.filter((other) => other !== entry) : [...list, entry];
}
