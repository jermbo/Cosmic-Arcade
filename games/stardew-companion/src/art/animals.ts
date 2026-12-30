// Small pictures of the farm animals, in the app's own style. They are not the pictures of the game.
import type { AnimalId } from '../core/types.ts';
import { PAINT } from './colors.ts';
import type { Paint } from './colors.ts';
import { Painter } from './painter.ts';
import type { Shape } from './painter.ts';

const EYE = '#2b1a12';

/** They all look to the left. `body`, `second` and `third` are colors. */
type Draw = (p: Painter, body: string, second: string, third: string) => unknown;

/** `beak` and `comb`. */
const bird: Draw = (p, body, beak, comb) => p.line(7, 13, 7, 14, beak).line(10, 13, 10, 14, beak).poly([9, 9, 14.6, 4, 14.6, 10, 12, 12], body).oval(9, 9.6, 4.8, 3.6, body).oval(5.4, 5.6, 2.6, 2.8, body).box(4, 6, 4, 4, body).box(4, 1, 1, 2, comb).box(6, 1, 1, 2, comb).box(4, 2, 4, 1, comb).box(1, 5, 2, 2, beak).dots(comb, 3, 8, 3, 7).dots(EYE, 4, 5);

/** `muzzle` and `hooves`. The spots of a cow and the wool of a sheep come on top. */
const onFourLegs: Draw = (p, body, muzzle, hooves) => p.box(5, 11, 2, 3, body).box(11, 11, 2, 3, body).box(5, 13, 2, 1, hooves).box(11, 13, 2, 1, hooves).box(5, 6, 9, 6, body).box(1, 4, 5, 5, body).box(1, 7, 3, 2, muzzle).dots(EYE, 3, 5);

const DRAWINGS = {
	bird,
	duck: (p, body, bill, wing) => p.box(7, 13, 2, 1, bill).box(10, 13, 2, 1, bill).poly([10, 8, 14.8, 6, 14, 11], body).oval(9, 10, 5, 3.2, body).oval(5.6, 5, 2.7, 2.7, body).box(5, 6, 3, 4, body).box(1, 5, 3, 1, bill).box(2, 6, 2, 1, bill).oval(10, 9.8, 2.6, 1.5, wing).dots(EYE, 5, 4),
	cow: (p, body, spots, muzzle) => { onFourLegs(p, body, muzzle, '#5f3c25'); p.box(8, 6, 3, 3, spots).box(12, 8, 2, 3, spots).box(4, 4, 2, 2, spots).line(1, 2, 1, 3, '#f4e2b0').line(5, 2, 5, 3, '#f4e2b0').line(14, 6, 14, 9, spots).box(8, 12, 2, 1, muzzle).dots(EYE, 3, 5); },
	goat: (p, body, horns, beard) => { onFourLegs(p, body, beard, horns); p.line(3, 1, 3, 3, horns).line(5, 1, 5, 3, horns).dots(horns, 6, 1).line(2, 9, 2, 11, beard).box(5, 5, 2, 1, horns).dots(body, 14, 5, 14, 6); },
	sheep: (p, wool, face, legs) => p.box(5, 11, 2, 3, legs).box(11, 11, 2, 3, legs).oval(6.4, 7, 2.8, 3, wool).oval(9.4, 5.6, 3.4, 2.8, wool).oval(12, 7.4, 2.8, 3, wool).oval(9.4, 9.4, 4.8, 2.8, wool).box(2, 5, 4, 5, face).box(3, 4, 4, 2, wool).dots(EYE, 3, 6),
	pig: (p, body, snout, hooves) => p.box(5, 12, 2, 2, hooves).box(10, 12, 2, 2, hooves).oval(9, 8.6, 5, 4, body).oval(5.2, 7.6, 3.2, 3.2, body).box(1, 7, 2, 3, snout).dots(EYE, 4, 6).dots(snout, 5, 3, 6, 4, 5, 4, 8, 4).line(14, 6, 14, 7, snout).dots(snout, 13, 5),
	rabbit: (p, body, ear, tail) => p.box(4, 1, 2, 5, body).box(7, 1, 2, 5, body).line(4, 2, 4, 4, ear).line(7, 2, 7, 4, ear).oval(9.6, 10.4, 4, 3.8, body).oval(5.6, 7.6, 3.2, 2.8, body).box(4, 12, 3, 2, body).box(8, 13, 4, 1, body).oval(13.4, 10, 1.6, 1.6, tail).dots(EYE, 4, 7).dots(ear, 2, 8),
	dinosaur: (p, body, belly, spikes) => p.box(6, 12, 2, 2, body).box(10, 12, 2, 2, body).poly([10, 8, 15, 11, 15, 13, 9, 13], body).oval(8.6, 9.6, 3.6, 3.6, body).box(5, 4, 4, 6, body).box(1, 3, 7, 4, body).oval(7, 10.6, 1.8, 2.2, belly).dots(spikes, 6, 2, 8, 3, 9, 5, 11, 7, 13, 9).line(1, 6, 4, 6, belly).dots(body, 4, 9).dots(EYE, 4, 4),
	ostrich: (p, body, skin, tips) => p.line(8, 11, 8, 14, skin).line(11, 11, 11, 14, skin).dots(skin, 7, 14, 10, 14).oval(10, 8.4, 4.4, 3.2, body).oval(13.4, 6.6, 1.6, 1.8, tips).box(4, 3, 2, 7, skin).box(5, 8, 3, 2, skin).box(3, 1, 4, 3, skin).box(1, 2, 2, 1, '#ef8b2c').dots(tips, 10, 9, 11, 9, 12, 8).dots(EYE, 4, 2),
} satisfies Record<string, Draw>;

type Look = [drawing: keyof typeof DRAWINGS, body: Paint, second: Paint, third: Paint];

const LOOKS: Record<AnimalId, Look> = {
	chicken: ['bird', 'white', 'amber', 'red'],
	'void-chicken': ['bird', 'black', 'crimson', 'red'],
	'golden-chicken': ['bird', 'gold', 'orange', 'red'],
	duck: ['duck', 'white', 'orange', 'silver'],
	cow: ['cow', 'white', 'brown', 'pink'],
	goat: ['goat', 'cream', 'dark', 'white'],
	sheep: ['sheep', 'white', 'tan', 'dark'],
	pig: ['pig', 'pink', 'rose', 'rose'],
	rabbit: ['rabbit', 'silver', 'pink', 'white'],
	dinosaur: ['dinosaur', 'leaf', 'lemon', 'orange'],
	ostrich: ['ostrich', 'black', 'skin', 'white'],
};

export const hasLook = (id: AnimalId): boolean => id in LOOKS;

const painted = new Map<AnimalId, Shape[]>();

export function paintAnimal(id: AnimalId): Shape[] {
	const known = painted.get(id);
	if (known) return known;
	const [drawing, body, second, third] = LOOKS[id] ?? LOOKS.chicken;
	const painter = new Painter();
	DRAWINGS[drawing](painter, PAINT[body], PAINT[second], PAINT[third]);
	const picture = painter.finish();
	painted.set(id, picture);
	return picture;
}
