export type PackKind = 'charm' | 'trick' | 'upgrade';
export type PackSize = 'small' | 'big' | 'foil';

export interface PackDef {
	kind: PackKind;
	size: PackSize;
	price: number;
	/** Cards shown. The player keeps one. */
	show: number;
	/** How often it shows in the shop, against the others. */
	weight: number;
}

const KIND_NAMES: Record<PackKind, string> = { charm: 'Charm', trick: 'Trick', upgrade: 'Upgrade' };
const SIZE_NAMES: Record<PackSize, string> = { small: 'Small', big: 'Big', foil: 'Foil' };

export const packName = (pack: PackDef) => `${SIZE_NAMES[pack.size]} ${KIND_NAMES[pack.kind]} pack`;

export const PACKS: Record<string, PackDef> = {
	smallCharm: { kind: 'charm', size: 'small', price: 4, show: 3, weight: 6 },
	bigCharm: { kind: 'charm', size: 'big', price: 6, show: 5, weight: 3 },
	foilCharm: { kind: 'charm', size: 'foil', price: 8, show: 3, weight: 2 },
	smallTrick: { kind: 'trick', size: 'small', price: 4, show: 3, weight: 4 },
	bigTrick: { kind: 'trick', size: 'big', price: 6, show: 5, weight: 2 },
	foilTrick: { kind: 'trick', size: 'foil', price: 8, show: 3, weight: 1 },
	smallUpgrade: { kind: 'upgrade', size: 'small', price: 4, show: 3, weight: 5 },
	bigUpgrade: { kind: 'upgrade', size: 'big', price: 6, show: 5, weight: 2 },
	foilUpgrade: { kind: 'upgrade', size: 'foil', price: 8, show: 3, weight: 2 },
};
