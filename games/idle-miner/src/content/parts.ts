// The parts an assembler makes. A part is the same on every planet. At home it is sold or kept for the skill tree.

import { FORM_BAR, FORM_STONE } from './items.ts';
import type { PlanetId } from './planets.ts';

export type PartId = 'brick' | 'plate';

/** What a part does when a ship brings it home: sell it, keep it, or keep it only while the tree still needs it. */
export type PartMode = 'sell' | 'keep' | 'fill';

export interface PartDef {
	name: string;
	/** Plural, for the costs of the tree. */
	plural: string;
	desc: string;
	color: string;
	light: string;
	/** Credits one part sells for, before research and stardust. The same on every planet. */
	value: number;
	/** Seconds per part at level 1. */
	time: number;
	/** What one part takes in: a count of one form of item, from any planet. */
	takes: { form: number; count: number }[];
	/** The recipe is open once this planet is open. */
	planet: PlanetId;
}

export const PARTS: Record<PartId, PartDef> = {
	brick: { name: 'Brick', plural: 'bricks', desc: 'Packed stone.', color: '#d9824f', light: '#ffc9a3', value: 3, time: 2, takes: [{ form: FORM_STONE, count: 3 }], planet: 'cinder' },
	plate: { name: 'Plate', plural: 'plates', desc: 'Two bars, pressed flat.', color: '#8fb8d9', light: '#e1f2ff', value: 12, time: 3, takes: [{ form: FORM_BAR, count: 2 }], planet: 'cinder' },
};

export const PART_IDS = Object.keys(PARTS) as PartId[];

/** The mode a part starts in. */
export const PART_MODE_DEFAULT: PartMode = 'fill';
export const PART_MODES: PartMode[] = ['fill', 'keep', 'sell'];
export const PART_MODE_NAMES: Record<PartMode, string> = { fill: 'Keep for the tree', keep: 'Keep all', sell: 'Sell' };
