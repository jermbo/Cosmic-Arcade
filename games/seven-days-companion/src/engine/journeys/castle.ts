// Stays on the ground. Each horde adds a line of defense around the keep.
import { COBBLESTONE, CONCRETE, STEEL, WOOD } from '../sample-kit.ts';
import type { Sample } from '../sample-kit.ts';
import { HALF, POLE } from '../../config/blocks.ts';
import type { Site } from '../site.ts';

/** The keep stands at the back of the yard. */
const KEEP = { x: 3, back: -13, front: -7 };
const WALL = { x: 11, back: -17, front: 6 };
const STOREY = 4;
const MIDDLE = -10;

function keepStorey(site: Site, z: number) {
	site.walls([-KEEP.x, KEEP.back, z], [KEEP.x, KEEP.front, z + 2]);
	site.fill([-KEEP.x, KEEP.back, z + 3], [KEEP.x, KEEP.front, z + 3]);
	site.walls([-KEEP.x, KEEP.back, z + STOREY], [KEEP.x, KEEP.front, z + STOREY], site.block(HALF));
	site.clear([-2, MIDDLE, z], [-2, MIDDLE, z + 3]);
	site.fit('ladder', [-2, MIDDLE, z], [-2, MIDDLE, z + 3]);
}

function keepWindows(site: Site, z: number) {
	for (const y of [KEEP.back, KEEP.front]) site.fill([-2, y, z + 1], [2, y, z + 1], site.block(POLE));
	for (const x of [-KEEP.x, KEEP.x]) site.fill([x, MIDDLE - 2, z + 1], [x, MIDDLE + 2, z + 1], site.block(POLE));
}

/** A tower of 3 by 3 with a low wall on top. */
function tower(site: Site, x: number, y: number, height: number) {
	site.walls([x - 1, y - 1, 0], [x + 1, y + 1, height - 1]);
	site.fill([x - 1, y - 1, height], [x + 1, y + 1, height]);
	site.walls([x - 1, y - 1, height + 1], [x + 1, y + 1, height + 1], site.block(HALF));
}

const CORNERS = [[-WALL.x, WALL.back], [WALL.x, WALL.back], [-WALL.x, WALL.front], [WALL.x, WALL.front]];

export const castle: Sample = {
	id: 'castle',
	name: 'The Castle',
	group: 'Journey',
	about: 'Stays on the ground, like a real castle. First the keep, then a wall, a moat and a yard full of turns. Each new line slows them down in front of the last one.',
	riff: 'Move the gate to a corner. Or fill the moat with spikes.',
	size: 51,
	days: [
		{
			day: 7,
			note: 'The keep: one wood storey, with stairs up to the roof. There is no door on the ground to break.',
			build(site) {
				site.material = WOOD;
				keepStorey(site, 0);
				site.path([[0, 0, 0], [0, KEEP.front + 1, STOREY], [0, KEEP.front, STOREY]]);
				site.fit('storage', [2, -12, 0]);
				site.fit('bed', [0, -12, 0]);
				site.fit('spikes', [-3, -5, 0], [-1, -1, 0]);
				site.fit('spikes', [1, -5, 0], [3, -1, 0]);
			},
			spots: [{ name: 'Roof of the keep', at: [0, MIDDLE, STOREY] }],
		},
		{
			day: 14,
			note: 'A cobblestone wall with one gate, and a second storey. The stairs move to the back, so they walk around the whole keep.',
			build(site) {
				site.upgrade(COBBLESTONE);
				site.clear([0, KEEP.front + 1, 0], [0, 0, STOREY]);
				keepStorey(site, STOREY);
				keepWindows(site, STOREY);
				site.path([[6, KEEP.back - 1, 0], [0, KEEP.back - 1, STOREY], [0, KEEP.back, STOREY]]);
				site.walls([-WALL.x, WALL.back, 0], [WALL.x, WALL.front, 2]);
				site.clear([0, WALL.front, 0], [0, WALL.front, 1]);
			},
			spots: [{ name: 'Hall', at: [0, MIDDLE, STOREY] }, { name: 'Roof of the keep', at: [0, -8, STOREY * 2] }],
		},
		{
			day: 21,
			note: 'Dig a moat 3 deep, and leave one row of earth as the bridge. Two gate towers and concrete walls.',
			build(site) {
				site.upgrade(CONCRETE);
				const [near, far] = [WALL.x + 2, WALL.x + 3];
				const [front, back] = [WALL.front + 2, WALL.back - 2];
				site.clear([-far, front, -3], [-1, front + 1, -1]);
				site.clear([1, front, -3], [far, front + 1, -1]);
				for (const x of [-far, near]) site.clear([x, back - 1, -3], [x + 1, front - 1, -1]);
				site.clear([1 - near, back - 1, -3], [near - 1, back, -1]);
				site.fit('spikes', [-far, front, -3], [-2, front + 1, -3]);
				// The ones that fall in get out here, and come to the bridge again.
				site.path([[9, front + 1, -3], [4, front + 1, 0]]);
				for (const x of [-3, 3]) tower(site, x, WALL.front, 5);
			},
			spots: [{ name: 'Hall', at: [0, MIDDLE, STOREY] }, { name: 'Roof of the keep', at: [0, -8, STOREY * 2] }],
		},
		{
			day: 28,
			note: 'Two walls across the yard, open at opposite ends. You look over them from the keep. Four corner towers with turrets.',
			build(site) {
				const inside = WALL.x - 1;
				site.fill([-inside, 2, 0], [inside - 1, 2, 2]);
				site.fill([1 - inside, -2, 0], [inside, -2, 2]);
				for (const [x, y] of CORNERS) {
					tower(site, x, y, 5);
					site.fit('turret', [x, y, 6], [x, y, 6], y > 0 ? 2 : 0);
				}
				site.fit('spikes', [-6, 0, 0], [6, 0, 0]);
				site.fit('generator', [2, -8, 0]);
			},
			spots: [{ name: 'Hall', at: [0, MIDDLE, STOREY] }, { name: 'Roof of the keep', at: [0, -8, STOREY * 2] }],
		},
		{
			day: 35,
			note: 'A steel keep with a third storey, and traps in the turns, where they have to slow down.',
			build(site) {
				site.upgrade(STEEL, ([x, y]) => Math.abs(x) <= KEEP.x && y >= KEEP.back && y <= KEEP.front);
				keepStorey(site, STOREY * 2);
				keepWindows(site, STOREY * 2);
				const inside = WALL.x - 1;
				site.fit('electric-fence', [inside, 2, 0]);
				site.fit('electric-fence', [-inside, -2, 0]);
				// In the wall and not next to it, or zombies use the trap as a step.
				for (const [x, y] of [[inside - 1, 2], [1 - inside, -2]]) {
					site.clear([x, y, 1]);
					site.fit('blade-trap', [x, y, 1]);
				}
				site.fit('dart-trap', [-KEEP.x - 1, -8, 0], [-KEEP.x - 1, -8, 0], 3);
				for (const x of [-KEEP.x, KEEP.x]) {
					site.put([x, KEEP.front, STOREY * 3]);
					site.fit('turret', [x, KEEP.front, STOREY * 3 + 1], [x, KEEP.front, STOREY * 3 + 1], 2);
				}
				site.fit('battery', [2, -9, 0]);
			},
			spots: [{ name: 'Hall', at: [0, MIDDLE, STOREY] }, { name: 'Roof of the keep', at: [0, -8, STOREY * 3] }],
		},
	],
};
