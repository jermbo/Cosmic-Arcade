// Small pictures of the buildings, in the app's own style. They are not the pictures of the game.
import type { BuildingId } from '../core/types.ts';
import { PAINT } from './colors.ts';
import { Painter } from './painter.ts';
import type { Shape } from './painter.ts';

const P = PAINT;
/** `size` is 0, 1 or 2: a bigger one gets more windows and a brighter roof. */
type Draw = (p: Painter, size: number) => unknown;

const ROOFS = [P.crimson, P.red, P.gold];

const barn: Draw = (p, size) => {
	p.box(2, 7, 12, 7, P.red).poly([8, 1, 13, 3, 15, 8, 1, 8, 3, 3], [P.dark, P.brown, P.gold][size]);
	p.box(7, 4, 2, 2, P.cream).box(5, 9, 6, 5, P.white).line(6, 10, 9, 13, P.crimson).line(9, 10, 6, 13, P.crimson);
	if (size > 0) p.box(3, 9, 1, 2, P.glow).box(12, 9, 1, 2, P.glow);
};

const coop: Draw = (p, size) => {
	p.box(3, 12, 1, 2, P.dark).box(12, 12, 1, 2, P.dark).box(2, 6, 12, 6, P.oak).poly([8, 1, 15, 7, 1, 7], [P.teal, P.blue, P.gold][size]);
	p.box(4, 8, 3, 4, P.dark).line(4, 12, 2, 14, P.tan).line(5, 12, 3, 14, P.tan).box(9, 8, 3, 2, P.glow);
	if (size > 0) p.box(7, 4, 2, 2, P.glow);
};

const shed: Draw = (p, size) => {
	p.box(2, 7, 12, 7, size > 0 ? P.oak : P.tan).poly([8, 2, 15, 8, 1, 8], ROOFS[size]).box(5, 9, 6, 5, P.dark).line(8, 9, 8, 13, P.wood).dots(P.gold, 7, 11, 9, 11);
	if (size > 0) p.box(3, 9, 1, 2, P.glow).box(12, 9, 1, 2, P.glow);
};

const house: Draw = (p, size) => {
	p.box(11, 2, 2, 4, P.stone).box(2, 7, 12, 7, P.cream).poly([8, 2, 15, 8, 1, 8], ROOFS[size]).box(4, 9, 3, 5, P.brown).dots(P.gold, 5, 11).box(9, 9, 3, 3, P.sky);
	if (size > 0) p.box(7, 5, 2, 2, P.glow);
};

/** `gem` is the color of the place that it takes you to. */
const obelisk = (gem: string): Draw => (p) => p.poly([8, 1, 10, 3, 11, 13, 5, 13, 6, 3], P.stone).box(3, 12, 10, 2, P.gray).box(7, 4, 2, 3, gem).dots(gem, 7, 9, 8, 10);

const DRAWINGS: Record<BuildingId, [draw: Draw, size?: number]> = {
	barn: [barn], 'big-barn': [barn, 1], 'deluxe-barn': [barn, 2],
	coop: [coop], 'big-coop': [coop, 1], 'deluxe-coop': [coop, 2],
	shed: [shed], 'big-shed': [shed, 1],
	cabin: [house], 'house-upgrade-1': [house], 'house-upgrade-2': [house, 1], 'house-upgrade-3': [house, 2],
	silo: [(p) => p.box(4, 5, 8, 9, P.silver).oval(8, 5, 4, 3.8, P.red).line(4, 8, 11, 8, P.gray).line(4, 11, 11, 11, P.gray).box(7, 10, 2, 4, P.dark)],
	mill: [(p) => p.poly([6, 5, 10, 5, 12, 14, 4, 14], P.cream).poly([8, 3, 11, 6, 5, 6], P.red).box(7, 11, 2, 3, P.dark).line(3, 2, 12, 11, P.brown).line(12, 2, 3, 11, P.brown).box(2, 1, 2, 2, P.white).box(12, 1, 2, 2, P.white).box(2, 10, 2, 2, P.white).box(12, 10, 2, 2, P.white)],
	well: [(p) => p.box(3, 9, 10, 5, P.stone).oval(8, 9.5, 4, 1.4, P.blue).line(3, 4, 3, 9, P.brown).line(12, 4, 12, 9, P.brown).line(8, 5, 8, 7, P.tan).poly([8, 1, 15, 5, 1, 5], P.red)],
	stable: [(p) => p.box(2, 7, 12, 7, P.oak).poly([3, 2, 13, 2, 15, 7, 1, 7], P.forest).box(4, 8, 8, 6, P.dark).box(7, 9, 2, 5, P.tan).box(5, 9, 3, 2, P.tan).line(9, 8, 9, 11, P.black).dots(P.black, 7, 9)],
	'fish-pond': [(p) => p.oval(8, 8.5, 7, 5.4, P.stone).oval(8, 8.5, 5.4, 3.8, P.blue).oval(7.5, 8.5, 2, 1.1, P.orange).dots(P.orange, 10, 7, 10, 9).dots(P.cyan, 5, 6, 11, 11)],
	'slime-hutch': [(p) => p.box(2, 7, 12, 7, P.gray).poly([4, 2, 12, 2, 15, 7, 1, 7], P.indigo).oval(8, 12, 3, 2.8, P.lime).dots(P.black, 7, 11, 9, 11)],
	'shipping-bin': [(p) => p.box(2, 6, 12, 8, P.wood).box(1, 5, 14, 2, P.oak).box(7, 7, 2, 4, P.cream).dots(P.cream, 6, 9, 9, 9, 7, 11, 8, 11)],
	'pet-bowl': [(p) => p.poly([2, 8, 14, 8, 12, 14, 4, 14], P.blue).oval(8, 7.5, 6, 2, P.brown).dots(P.tan, 6, 6, 8, 7, 10, 6).box(6, 10, 4, 1, P.white)],
	'junimo-hut': [(p) => p.box(3, 8, 10, 6, P.wood).oval(8, 6, 7, 4.6, P.leaf).box(6, 10, 4, 4, P.dark).dots(P.yellow, 4, 5, 8, 3, 11, 6).dots(P.junimo, 7, 12, 8, 12)],
	'gold-clock': [(p) => p.box(5, 12, 6, 2, P.brown).oval(8, 7, 6.4, 6.2, P.gold).oval(8, 7, 4.4, 4.2, P.white).line(8, 4, 8, 7, P.black).line(8, 7, 10, 7, P.black)],
	'earth-obelisk': [obelisk(P.lime)], 'water-obelisk': [obelisk(P.cyan)], 'desert-obelisk': [obelisk(P.amber)], 'island-obelisk': [obelisk(P.lava)],
};

export const hasDrawing = (id: BuildingId): boolean => id in DRAWINGS;

const painted = new Map<BuildingId, Shape[]>();

export function paintBuilding(id: BuildingId): Shape[] {
	const known = painted.get(id);
	if (known) return known;
	const [draw, size = 0] = DRAWINGS[id] ?? DRAWINGS.shed;
	const painter = new Painter();
	draw(painter, size);
	const picture = painter.finish();
	painted.set(id, picture);
	return picture;
}
