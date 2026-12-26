// Ready parts, drawn as text. Each text is one layer from the bottom up, and each row is one line from the back to the front.
import { DOOR, LADDER, SPIKES } from '../config/blocks.ts';
import { block, EMPTY, fitting } from './cell.ts';
import type { Part } from './edit.ts';

const RAMP = 1;
const POLE = 3;
const HALF = 4;

/** `^ > v <` are ramps. They go up in the direction of the arrow. */
const LEGEND: Record<string, (material: number) => number> = {
	'.': () => EMPTY,
	'#': (material) => block(material),
	'^': (material) => block(material, RAMP, 0),
	'>': (material) => block(material, RAMP, 1),
	v: (material) => block(material, RAMP, 2),
	'<': (material) => block(material, RAMP, 3),
	'|': (material) => block(material, POLE),
	'-': (material) => block(material, HALF),
	D: () => fitting(DOOR),
	L: () => fitting(LADDER),
	X: () => fitting(SPIKES),
};

const DRAWINGS: { name: string; layers: string[][] }[] = [
	{
		name: 'Stair tower',
		layers: [
			['...', '.##', '.>#'],
			['..#', '.#^', '...'],
			['#<.', '.#.', '...'],
			['...', 'v#.', '#..'],
		],
	},
	{ name: 'Door entry', layers: [['#D#'], ['#D#'], ['###']] },
	{ name: 'Fighting window', layers: [['###'], ['|||'], ['###']] },
	{ name: 'Ladder wall', layers: [['#', 'L'], ['#', 'L'], ['#', 'L'], ['#', 'L']] },
	{
		name: 'Straight ramp',
		layers: [
			['#', '#', '#', '^'],
			['#', '#', '^', '.'],
			['#', '^', '.', '.'],
			['^', '.', '.', '.'],
		],
	},
	{ name: 'Bridge with a gap', layers: [['#', '#', '#', '.', '#', '#', '#']] },
	{ name: 'Spike field', layers: [['XXX', 'XXX', 'XXX']] },
];

export function readyParts(material: number): Part[] {
	return DRAWINGS.map(({ name, layers }) => ({
		name,
		width: layers[0][0].length,
		depth: layers[0].length,
		height: layers.length,
		cells: layers.flatMap((rows) => rows.flatMap((row) => [...row].map((mark) => LEGEND[mark](material)))),
	}));
}
