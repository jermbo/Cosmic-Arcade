/** What the player can buy to wear. Add a line to add a thing to the locker. */

export type GearKind = 'suit' | 'board' | 'relic';

interface GearBase {
	id: string;
	name: string;
	price: number;
}
export interface Suit extends GearBase {
	suit: string;
	plate: string;
	trim: string;
	visor: string;
	scarf: string;
}
export interface Board extends GearBase {
	deck: string;
	glow: string;
}
export interface Relic extends GearBase {
	glow: string;
	shape: 'gem' | 'cube' | 'ring' | 'star';
}

export const SUITS: readonly Suit[] = [
	{ id: 'pathfinder', name: 'Pathfinder', price: 0, suit: '#1f2934', plate: '#f1efe9', trim: '#58e6ff', visor: '#ffb070', scarf: '#ff6a2b' },
	{ id: 'nightshift', name: 'Night shift', price: 300, suit: '#12161c', plate: '#3a4654', trim: '#b7ff5a', visor: '#b7ff5a', scarf: '#d9e2ea' },
	{ id: 'marigold', name: 'Marigold', price: 500, suit: '#33302c', plate: '#f2b233', trim: '#fff1c9', visor: '#2a3c4f', scarf: '#2f6f8f' },
	{ id: 'redshift', name: 'Redshift', price: 800, suit: '#2a1a1c', plate: '#d43d33', trim: '#ffd9c2', visor: '#ffe3a1', scarf: '#f3efe6' },
	{ id: 'seafoam', name: 'Seafoam', price: 1100, suit: '#17343a', plate: '#a5e3d0', trim: '#ffffff', visor: '#ff8f6b', scarf: '#ff8f6b' },
	{ id: 'eclipse', name: 'Eclipse', price: 2000, suit: '#08090b', plate: '#17191d', trim: '#ffb12e', visor: '#ffb12e', scarf: '#ffb12e' },
];

export const BOARDS: readonly Board[] = [
	{ id: 'glacier', name: 'Glacier', price: 0, deck: '#eef3f6', glow: '#58e6ff' },
	{ id: 'coal', name: 'Coal', price: 250, deck: '#1b1f25', glow: '#ff7a3c' },
	{ id: 'comet', name: 'Comet', price: 600, deck: '#f2b233', glow: '#fff0b8' },
	{ id: 'aurora', name: 'Aurora', price: 1300, deck: '#1f4a4d', glow: '#7dffb0' },
];

export const RELICS: readonly Relic[] = [
	{ id: 'ember', name: 'Ember', price: 0, glow: '#ffb03a', shape: 'gem' },
	{ id: 'cube', name: 'The cube', price: 250, glow: '#6fffd2', shape: 'cube' },
	{ id: 'halo', name: 'Halo', price: 600, glow: '#ff6a4a', shape: 'ring' },
	{ id: 'northstar', name: 'North star', price: 1300, glow: '#dff6ff', shape: 'star' },
];

export interface Outfit {
	suit: Suit;
	board: Board;
	relic: Relic;
}

const find = <Item extends GearBase>(list: readonly Item[], id: string): Item => list.find((item) => item.id === id) ?? list[0];

export const outfitOf = (worn: Record<GearKind, string>): Outfit => ({
	suit: find(SUITS, worn.suit),
	board: find(BOARDS, worn.board),
	relic: find(RELICS, worn.relic),
});
