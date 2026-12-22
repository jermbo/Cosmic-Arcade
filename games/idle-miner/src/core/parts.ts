// Parts at home: sell or keep each one that a ship brings, and spend the kept ones on the skill tree.

import { PART_IDS, PART_MODES } from '../content/parts.ts';
import type { PartId } from '../content/parts.ts';
import { TREE, TREE_IDS } from '../content/tree.ts';
import type { TreeId } from '../content/tree.ts';
import type { Game } from './game.ts';

/** Parts that the nodes still to buy ask for, added up. */
export function partsWanted(g: Game, id: PartId): number {
	let sum = 0;
	for (const n of TREE_IDS) if (!g.tree.includes(n)) sum += TREE[n].cost[id] ?? 0;
	return sum;
}

/** Does a part that arrives home now stay in the hold? */
export function keepsPart(g: Game, id: PartId): boolean {
	switch (g.partMode[id]) {
		case 'keep':
			return true;
		case 'sell':
			return false;
		case 'fill':
			return g.parts[id] < partsWanted(g, id);
	}
}

/** The next mode of a part: fill, keep, sell, and round again. */
export function cyclePartMode(g: Game, id: PartId) {
	g.partMode[id] = PART_MODES[(PART_MODES.indexOf(g.partMode[id]) + 1) % PART_MODES.length];
}

export function canBuyNode(g: Game, id: TreeId): boolean {
	if (g.tree.includes(id)) return false;
	return PART_IDS.every((p) => g.parts[p] >= (TREE[id].cost[p] ?? 0));
}

export function buyNode(g: Game, id: TreeId): boolean {
	if (!canBuyNode(g, id)) return false;
	for (const p of PART_IDS) g.parts[p] -= TREE[id].cost[p] ?? 0;
	g.tree.push(id);
	return true;
}
