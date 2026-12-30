// What Robin and the Wizard build, and what each building takes.
import buildingJson from '../data/buildings.json' with { type: 'json' };
import { animals } from './animals.ts';
import { push } from './groups.ts';
import type { Animal, Building, ItemCount, ItemId } from './types.ts';

export const buildings = buildingJson as Building[];
export const buildingById = new Map(buildings.map((building) => [building.id, building]));

const usersOf = new Map<ItemId, Building[]>();
for (const building of buildings) for (const { item } of building.materials) push(usersOf, item, building);

/** The buildings that need this material. */
export const buildingsUsing = (id: ItemId): Building[] => usersOf.get(id) ?? [];

/** The way to a building, from the first one: a Coop, a Big Coop, and then a Deluxe Coop. */
export function chainOf(building: Building): Building[] {
	const before = building.upgradeOf && buildingById.get(building.upgradeOf);
	return before ? [...chainOf(before), building] : [building];
}

/** What a few buildings take together. */
export function totalOf(chain: Building[]): { price: number; materials: ItemCount[] } {
	const counts = new Map<ItemId, number>();
	for (const { item, count } of chain.flatMap(({ materials }) => materials)) counts.set(item, (counts.get(item) ?? 0) + count);
	return { price: chain.reduce((sum, { price }) => sum + price, 0), materials: [...counts].map(([item, count]) => ({ item, count })) };
}

/** An animal of a Coop can live in a Big Coop too. */
export function animalsIn(building: Building): Animal[] {
	const names = chainOf(building).map(({ name }) => name);
	return animals.filter((animal) => names.includes(animal.building));
}

export const homeOf = (animal: Animal): Building => buildings.find(({ name }) => name === animal.building)!;

export type BuildingGroup = { id: string; title: string; buildings: Building[] };

function groupOf(building: Building): string {
	if (building.builder === 'wizard') return 'wizard';
	if (building.id.startsWith('house-upgrade')) return 'house';
	return animalsIn(building).length > 0 ? 'animals' : 'farm';
}

/** A Barn and a Coop come first, then the Big ones, and then the Deluxe ones. */
const stepOf = (building: Building): number => chainOf(building).length;

export const buildingGroups: BuildingGroup[] = [
	{ id: 'animals', title: 'Homes for animals' },
	{ id: 'farm', title: 'On the farm' },
	{ id: 'house', title: 'Your house' },
	{ id: 'wizard', title: 'From the Wizard' },
].map((group) => ({ ...group, buildings: buildings.filter((building) => groupOf(building) === group.id).sort((a, b) => stepOf(a) - stepOf(b)) }));
