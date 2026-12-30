// The colors that the canvas draws with. The colors of the page are in app.css.
export interface Palette {
	paper: string;
	line: string;
	ink: string;
	earth: string;
	hole: string;
	held: string;
	safe: string;
	close: string;
	falls: string;
	route: string;
	blindRoute: string;
	otherRoute: string;
	newRoute: string;
	landing: string;
	player: string;
	select: string;
	/** The 3D ground, from the top down. */
	soil: [string, string, string];
}

const DAY: Palette = {
	paper: '#eef0e8',
	line: '#c3c9b9',
	ink: '#20261f',
	earth: '#b89a74',
	hole: '#6d5a44',
	held: '#ffffff',
	safe: '#4fb36e',
	close: '#f5b915',
	falls: '#e5352b',
	route: '#e5352b',
	blindRoute: '#b98a86',
	otherRoute: '#8a6fd1',
	newRoute: '#1b7fd4',
	landing: '#e5352b',
	player: '#c8f03c',
	select: '#1b7fd4',
	soil: ['#a9b27c', '#a98658', '#7f6242'],
};

const DARK: Palette = {
	...DAY,
	paper: '#232a24',
	line: '#3b453b',
	ink: '#eef1e6',
	earth: '#6b5840',
	hole: '#15120e',
	held: '#dfe4d8',
	soil: ['#6f7a4d', '#7a6040', '#574430'],
};

/** Horde night. The route is bright on dark red, so it is the first thing you see. */
const HORDE: Palette = {
	...DAY,
	paper: '#4a1f25',
	line: '#6b333a',
	ink: '#ffece2',
	earth: '#6e4636',
	hole: '#1f0b0f',
	route: '#d9ff45',
	blindRoute: '#8d7b6a',
	otherRoute: '#ff9d5c',
	newRoute: '#66d4ff',
	landing: '#ff6a4d',
	select: '#66d4ff',
	soil: ['#7a4a44', '#6a3d35', '#4a2a28'],
};

/** Construction. Blue paper with light lines, so the colors of the blocks stand out. */
const BLUEPRINT: Palette = {
	...DAY,
	paper: '#1d4e78',
	line: '#3c719d',
	ink: '#eaf4ff',
	earth: '#4a5a62',
	hole: '#0f2e4a',
	select: '#ffd84a',
	soil: ['#6d8a86', '#5a6c70', '#3f5058'],
};

export type Mood = 'day' | 'dark' | 'horde' | 'blueprint';
export const PALETTES: Record<Mood, Palette> = { day: DAY, dark: DARK, horde: HORDE, blueprint: BLUEPRINT };
