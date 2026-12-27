// The picture of an item. Your own file in src/art/own wins; if there is none, the app paints one.
import type { Item } from '../core/types.ts';
import { PAINT } from './colors.ts';
import type { Paint } from './colors.ts';
import { LOOKS } from './item-looks.ts';
import { ruleFor } from './item-rules.ts';
import type { Look } from './item-rules.ts';
import { Painter } from './painter.ts';
import type { Shape } from './painter.ts';
import { SHAPES } from './shapes/index.ts';
import type { ShapeName } from './shapes/index.ts';

const looks = new Map<string, Look>(
	LOOKS.split('\n').flatMap((line) => {
		const [name, text] = line.split(' = ');
		if (!text) return [];
		const [shape, main, second = main, third = second] = text.split(' ');
		return [[name, [shape as ShapeName, main as Paint, second as Paint, third as Paint]]];
	}),
);

/** The names in the list, so a test can find one that is spelled wrong. */
export const NAMES_WITH_A_LOOK = [...looks.keys()];

/** A seed packet shows the color of the crop that grows from it. */
function packetLook(item: Item): Look | null {
	const crop = /^(.+) (Seeds|Sapling)$/.exec(item.name)?.[1];
	const look = crop && looks.get(crop);
	if (!look) return null;
	return item.name.endsWith('Sapling') ? ['sapling', look[1], 'leaf', 'leaf'] : ['packet', look[1], 'cream', look[2]];
}

export function lookOf(item: Item): Look | null {
	return looks.get(item.name) ?? packetLook(item) ?? ruleFor(item);
}

const painted = new Map<string, Shape[]>();

export function paintItem(item: Item): Shape[] {
	const known = painted.get(item.id);
	if (known) return known;
	const [shape, main, second, third] = lookOf(item) ?? ['box', 'wood', 'oak', 'gold'];
	const painter = new Painter();
	SHAPES[shape](painter, PAINT[main], PAINT[second], PAINT[third]);
	const picture = painter.finish();
	painted.set(item.id, picture);
	return picture;
}
