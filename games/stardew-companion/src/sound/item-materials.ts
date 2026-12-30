// What an item sounds like when its page lands: a fish splashes, a gem rings, a book thumps.
import type { Item } from '../core/types.ts';
import type { Material } from './materials.ts';

const BY_NAME: [RegExp, Material][] = [
	[/\b(wood|hardwood|driftwood|log|stump|plank|oak|maple|pine|mahogany|walnut|fence|chest|barrel|keg|table|chair|bench|crate)\b/i, 'wood'],
	[/\b(stone|geode|coal|ore|clay|rock|marble|brick|statue|fossil)\b/i, 'stone'],
	[/\b(bar|anchor|sprinkler|bell|lamp|furnace|key|iron|copper|steel|wire)\b/i, 'metal'],
	[/\b(crystal|diamond|quartz|prismatic|glass|jelly|juice|wine|oil|honey|mead|beer|ale|elixir|tonic|milk)\b/i, 'crystal'],
	[/\b(seaweed|algae|water|pearl|pond|aquarium|tank)\b/i, 'water'],
	[/\b(rug|curtain|bed|wallpaper|banner|wool|cloth|couch|sofa)\b/i, 'cloth'],
	[/\b(tree|plant|bush|flower|fern|leaf)\b/i, 'leaf'],
];

const BY_KIND: Record<string, Material> = {
	'Animal product': 'round', 'Artisan good': 'bowl', Artifact: 'stone', Bait: 'seeds', Book: 'book', Clothing: 'cloth', Crafted: 'wood', Crop: 'leaf', Dish: 'bowl',
	Fertilizer: 'seeds', Fish: 'water', Flower: 'leaf', Footwear: 'cloth', Forage: 'leaf', Fossil: 'stone', Fruit: 'round', Furniture: 'wood', Hat: 'cloth', Mineral: 'crystal',
	'Monster loot': 'round', Mushroom: 'round', Resource: 'stone', Ring: 'metal', Seed: 'seeds', 'Special item': 'crystal', Tackle: 'metal', Tool: 'metal',
	Trash: 'metal', Trinket: 'crystal', Vegetable: 'round', Weapon: 'metal',
};

/** The kind says enough for these. A "Glass Shards" bait would be odd. */
const KIND_FIRST = new Set(['Fish', 'Book', 'Seed', 'Dish', 'Hat', 'Clothing', 'Footwear', 'Ring', 'Weapon', 'Tool']);

export function materialOf(item: Item): Material {
	const byKind = BY_KIND[item.kind] ?? 'touch';
	if (KIND_FIRST.has(item.kind)) return byKind;
	return BY_NAME.find(([words]) => words.test(item.name))?.[1] ?? byKind;
}
