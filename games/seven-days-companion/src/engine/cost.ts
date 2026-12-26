// What a base costs. Costs add up: concrete costs wood, cobblestone and concrete mix.
import { FITTINGS } from '../config/blocks.ts';
import type { GameData } from '../config/blocks.ts';
import { firstMaterial, fittingOf, isBlock, isFitting, lastMaterial } from './cell.ts';

/** The amount of each thing to gather, in the order of the materials. */
export type Materials = number[];

export interface Cost {
	/** The first build. */
	first: Materials;
	/** What the upgrades add. */
	upgrades: Materials;
	blocks: number;
	/** How many of each fitting, in the order of FITTINGS. */
	fittings: number[];
}

export const noMaterials = (data: GameData): Materials => data.materials.map(() => 0);
export const addUp = (a: Materials, b: Materials): Materials => a.map((amount, material) => amount + b[material]);

/** Adds what one block costs, from the material it has (-1 for none) to the one it gets. */
function addBlock(total: Materials, from: number, to: number, data: GameData) {
	for (let material = from + 1; material <= to; material++) total[material] += data.materials[material].addCost;
}

export function costOf(cells: Iterable<number>, data: GameData): Cost {
	const cost: Cost = { first: noMaterials(data), upgrades: noMaterials(data), blocks: 0, fittings: FITTINGS.map(() => 0) };
	for (const cell of cells) {
		if (isBlock(cell)) {
			cost.blocks++;
			addBlock(cost.first, -1, firstMaterial(cell), data);
			addBlock(cost.upgrades, firstMaterial(cell), lastMaterial(cell), data);
		} else if (isFitting(cell)) {
			cost.fittings[fittingOf(cell)]++;
		}
	}
	cost.fittings = cost.fittings.map((count, kind) => Math.ceil(count / FITTINGS[kind].tall));
	return cost;
}
