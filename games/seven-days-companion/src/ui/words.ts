// Words that more than one screen uses.
import { FITTINGS, SHAPES } from '../config/blocks.ts';
import type { GameData } from '../config/blocks.ts';
import type { Materials } from '../engine/cost.ts';
import { layerName, spotOf } from '../engine/grid.ts';
import type { BrushKind } from '../state/workspace.svelte.ts';

export const TURN_NAMES = ['back', 'right', 'front', 'left'];
export const COMPASS = ['north', 'east', 'south', 'west'];

export const numberText = (value: number): string => Math.round(value).toLocaleString('en');
export const count = (amount: number, one: string, many = `${one}s`): string => `${numberText(amount)} ${amount === 1 ? one : many}`;

export function kindName(kind: BrushKind): string {
	if (kind.type === 'earth') return 'Earth';
	return kind.type === 'fitting' ? FITTINGS[kind.fitting].name : SHAPES[kind.shape].name;
}

export function fittingsText(fittings: number[]): string {
	return fittings.flatMap((amount, kind) => (amount ? [count(amount, FITTINGS[kind].name.toLowerCase(), FITTINGS[kind].plural)] : [])).join(', ');
}

export const materialsText = (amounts: Materials, data: GameData): string => amounts.flatMap((amount, material) => (amount ? [`${numberText(amount)} ${data.materials[material].addName.toLowerCase()}`] : [])).join(', ');

export function placeText(size: number, index: number): string {
	const { x, y, z } = spotOf(size, index);
	return `level ${layerName(z)}, column ${x + 1}, row ${y + 1}`;
}
