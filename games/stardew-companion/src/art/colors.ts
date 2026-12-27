/** The paint box for the item pictures. */
export const PAINT = {
	white: '#fbf6e6', cream: '#f4e2b0', sand: '#dfc07c', tan: '#c99a5e', brown: '#96602f', dark: '#5f3c25', black: '#3d3743',
	gray: '#9b9aa8', silver: '#c9ccd8', stone: '#85838f', steel: '#a4b8cf',
	red: '#d8433b', crimson: '#a52a3c', pink: '#f08fb0', rose: '#e0608c', coral: '#f58a6b', orange: '#ef8b2c', amber: '#f0ab3a', yellow: '#f8d84a', lemon: '#f6ec86',
	lime: '#a5d545', green: '#5fa83f', forest: '#357040', olive: '#8a9440', mint: '#9fe0bc', teal: '#38a095',
	cyan: '#6fd3e8', sky: '#92c8f0', blue: '#4579d0', navy: '#34457f', indigo: '#5b50b0', violet: '#8a56c0', purple: '#6d3a93', lilac: '#c9a0e4', magenta: '#cc48b0', plum: '#6c2f55',
	copper: '#cc7540', iron: '#b9b4b4', gold: '#f4bf38', iridium: '#7f4fb8', wood: '#ab713c', oak: '#c68d4c', birch: '#e8cf9e', walnut: '#7a4a2c', mahogany: '#8f3c2e',
	leaf: '#62ac44', skin: '#f3c79a', brownskin: '#8f5a3a', glow: '#fff3a6', lava: '#ff6a2a', void: '#4a2f5c', joja: '#3b62c8', junimo: '#7fcf4a',
} as const;

export type Paint = keyof typeof PAINT;
