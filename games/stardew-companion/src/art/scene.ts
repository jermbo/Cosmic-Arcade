// The little farm on the home screen, drawn as pixels. The colors come from CSS, so day turns to night with the theme.

export const SCENE = { width: 120, height: 44 };

export type Layer = { name: string; path: string };

const dots = new Map<string, string>();

function box(name: string, x: number, y: number, width: number, height: number) {
	dots.set(name, `${dots.get(name) ?? ''}M${x} ${y}h${width}v${height}h${-width}z`);
}

/** A hill as steps: `top` gives the height of the ground at each pixel. */
function hill(name: string, top: (x: number) => number) {
	for (let x = 0; x < SCENE.width; x++) {
		const y = Math.round(top(x));
		box(name, x, y, 1, SCENE.height - y);
	}
}

function pine(x: number, y: number) {
	box('trunk', x, y, 1, 2);
	[1, 3, 3, 5, 5, 7].forEach((width, row) => box('tree', x - (width - 1) / 2, y - 6 + row, width, 1));
}

function cloud(x: number, y: number) {
	box('cloud', x + 2, y, 5, 1);
	box('cloud', x, y + 1, 10, 1);
	box('cloud', x - 1, y + 2, 13, 1);
}

function barn(x: number, y: number) {
	[4, 8, 12, 16].forEach((width, row) => box('roof', x + 9 - width / 2, y + row, width, 1));
	box('roof', x, y + 4, 18, 1);
	box('barn', x + 1, y + 5, 16, 9);
	box('trim', x + 6, y + 8, 6, 6);
	box('door', x + 7, y + 9, 4, 5);
	box('window', x + 8, y + 5, 2, 2);
	box('window', x + 2, y + 8, 2, 2);
	box('window', x + 14, y + 8, 2, 2);
}

function crops(x: number, y: number, count: number) {
	box('soil', x - 1, y + 2, count * 4 + 1, 1);
	for (let at = 0; at < count; at++) {
		box('leaf', x + at * 4, y + 1, 3, 1);
		box(at % 2 ? 'pumpkin' : 'leaf', x + at * 4 + 1, y, 1, 1);
	}
}

const STARS = [[6, 4], [17, 9], [29, 3], [41, 7], [52, 3], [63, 10], [72, 5], [84, 3], [111, 6], [115, 14], [35, 13], [12, 16]];
for (const [x, y] of STARS) box('star', x, y, 1, 1);

box('orb', 96, 4, 6, 10);
box('orb', 95, 5, 8, 8);
box('orb', 94, 6, 10, 6);
cloud(20, 7);
cloud(66, 12);

hill('far', (x) => 25 + Math.sin(x / 11) * 4 + Math.sin(x / 5) * 1.2);
for (const x of [8, 14, 48, 55, 61, 108]) pine(x, 27 + (x % 3));
barn(74, 19);
hill('near', (x) => 33 + Math.sin(x / 17 + 2) * 1.6);
crops(10, 37, 6);
crops(14, 41, 6);
crops(48, 38, 5);
for (let x = 90; x < 120; x += 5) {
	box('fence', x, 36, 1, 4);
	box('fence', x, 37, 5, 1);
}

const ORDER = ['star', 'orb', 'cloud', 'far', 'trunk', 'tree', 'roof', 'barn', 'trim', 'door', 'window', 'near', 'soil', 'leaf', 'pumpkin', 'fence'];
export const sceneLayers: Layer[] = ORDER.map((name) => ({ name, path: dots.get(name) ?? '' }));
