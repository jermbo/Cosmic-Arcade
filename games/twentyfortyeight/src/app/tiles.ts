/** Tile colors, as data. A set has ten colors, for 2 up to 1024. The tiles from 2048 up look the same in every set. */

export interface TileSet {
	id: string;
	name: string;
	blurb: string;
	price: number;
	/** CSS colors for 2, 4, 8 … 1024. All are light enough for dark numbers. */
	colors: string[];
}

export const TILE_SETS: TileSet[] = [
	{
		id: 'clay',
		name: 'Clay',
		blurb: 'Every number has its own color.',
		price: 0,
		// The kit's palette, so it follows light and dark themes. The two smallest are pale, so the big ones stand out.
		colors: [
			'color-mix(in oklab, var(--c9) 30%, #fff)',
			'color-mix(in oklab, var(--c8) 50%, #fff)',
			'var(--c2)',
			'var(--c5)',
			'var(--c0)',
			'var(--c7)',
			'color-mix(in oklab, var(--c4) 80%, #fff)',
			'color-mix(in oklab, var(--c1) 82%, #fff)',
			'var(--c6)',
			'var(--c3)',
		],
	},
	{
		id: 'ember',
		name: 'Ember',
		blurb: 'Gets hotter as the numbers climb.',
		price: 60,
		colors: ['#fff4e4', '#ffe6c4', '#ffd59c', '#ffc172', '#ffab52', '#ff9541', '#fc8149', '#f9705a', '#f5697a', '#f078a4'],
	},
	{
		id: 'lagoon',
		name: 'Lagoon',
		blurb: 'From white foam to deep water.',
		price: 90,
		colors: ['#f2fbf6', '#d6f4e8', '#b0ead9', '#88dccf', '#66cbcb', '#5cb8d1', '#6fa8dd', '#8b9de6', '#a894ea', '#c58fe6'],
	},
];

const GOLD = 'linear-gradient(150deg, #fff0ae, #ffc93c 45%, #f09a1c)';
const NIGHT = 'linear-gradient(150deg, #4a3a6b, #2a2140 60%, #1c1530)';

export const tileSetById = (id: string) => TILE_SETS.find((s) => s.id === id) ?? TILE_SETS[0];

export type Rank = 'plain' | 'gold' | 'night';

/** 2048 is gold. Everything bigger is a night tile with gold numbers. */
export const rankOf = (value: number): Rank => (value < 2048 ? 'plain' : value === 2048 ? 'gold' : 'night');

/** The background of a tile. */
export function tileColor(set: TileSet, value: number): string {
	const rank = rankOf(value);
	if (rank === 'gold') return GOLD;
	if (rank === 'night') return NIGHT;
	return set.colors[Math.log2(value) - 1];
}
