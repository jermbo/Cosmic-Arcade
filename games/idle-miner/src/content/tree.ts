// The skill tree: big unlocks that cost parts, not credits. Each node is bought once.

import type { Effect } from './effects.ts';
import type { PartId } from './parts.ts';

export interface TreeDef {
	name: string;
	desc: string;
	/** The parts it takes. */
	cost: Partial<Record<PartId, number>>;
	effects: Effect[];
}

export type TreeId = 'quickBelts' | 'bridgeWorks' | 'tradePact';

export const TREE: Record<TreeId, TreeDef> = {
	quickBelts: { name: 'Quick Belts', desc: 'All belts move 40% faster.', cost: { brick: 20 }, effects: [{ stat: 'beltSpeed', add: 0.6 }] },
	bridgeWorks: { name: 'Bridge Works', desc: 'Crossings and bridges, without the research.', cost: { plate: 20 }, effects: [{ power: 'beltCrossings' }] },
	tradePact: { name: 'Trade Pact', desc: 'All cargo sells for 15% more.', cost: { brick: 10, plate: 15 }, effects: [{ stat: 'sales', add: 0.15 }] },
};

export const TREE_IDS = Object.keys(TREE) as TreeId[];
