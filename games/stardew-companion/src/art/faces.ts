// Small faces for the villagers, in the app's own style. They are not the game's portraits.
import { PAINT } from './colors.ts';
import type { Paint } from './colors.ts';
import { mix, Painter } from './painter.ts';
import type { Shape } from './painter.ts';

type Hair = 'short' | 'spiky' | 'long' | 'bob' | 'bun' | 'braid' | 'curly' | 'bald' | 'messy';
type Extra = 'glasses' | 'beard' | 'mustache' | 'cap' | 'hat' | 'wizardhat' | 'bow' | 'stubble' | 'helmet' | 'shadow' | 'leaf';
type Face = { hair: Hair; color: Paint; clothes: Paint; skin?: Paint; extras?: Extra[]; beard?: Paint };

const FACES: Record<string, Face> = {
	abigail: { hair: 'long', color: 'violet', clothes: 'navy' },
	alex: { hair: 'spiky', color: 'brown', clothes: 'green' },
	caroline: { hair: 'long', color: 'forest', clothes: 'orange' },
	clint: { hair: 'short', color: 'walnut', clothes: 'tan', extras: ['beard'], beard: 'walnut' },
	demetrius: { hair: 'short', color: 'black', clothes: 'silver', skin: 'brownskin' },
	dwarf: { hair: 'bald', color: 'copper', clothes: 'copper', extras: ['helmet'] },
	elliott: { hair: 'long', color: 'copper', clothes: 'crimson' },
	emily: { hair: 'bob', color: 'blue', clothes: 'red' },
	evelyn: { hair: 'bun', color: 'silver', clothes: 'rose' },
	george: { hair: 'bald', color: 'silver', clothes: 'brown', extras: ['mustache'], beard: 'silver' },
	gus: { hair: 'short', color: 'walnut', clothes: 'blue', extras: ['mustache'], beard: 'walnut' },
	haley: { hair: 'long', color: 'yellow', clothes: 'sky' },
	harvey: { hair: 'short', color: 'walnut', clothes: 'forest', extras: ['glasses', 'mustache'], beard: 'walnut' },
	jas: { hair: 'long', color: 'indigo', clothes: 'lilac', extras: ['bow'] },
	jodi: { hair: 'braid', color: 'mahogany', clothes: 'teal' },
	kent: { hair: 'short', color: 'tan', clothes: 'olive' },
	krobus: { hair: 'bald', color: 'black', clothes: 'black', extras: ['shadow'] },
	leah: { hair: 'braid', color: 'orange', clothes: 'green' },
	leo: { hair: 'messy', color: 'walnut', clothes: 'lime', skin: 'tan', extras: ['leaf'] },
	lewis: { hair: 'short', color: 'silver', clothes: 'olive', extras: ['cap', 'mustache'], beard: 'silver' },
	linus: { hair: 'messy', color: 'silver', clothes: 'amber', extras: ['beard'], beard: 'silver' },
	marnie: { hair: 'braid', color: 'brown', clothes: 'green' },
	maru: { hair: 'bob', color: 'mahogany', clothes: 'coral', skin: 'brownskin', extras: ['glasses'] },
	pam: { hair: 'curly', color: 'yellow', clothes: 'violet' },
	penny: { hair: 'bun', color: 'orange', clothes: 'yellow' },
	pierre: { hair: 'short', color: 'brown', clothes: 'amber', extras: ['glasses'] },
	robin: { hair: 'bun', color: 'orange', clothes: 'amber' },
	sam: { hair: 'spiky', color: 'yellow', clothes: 'blue' },
	sandy: { hair: 'long', color: 'pink', clothes: 'teal', extras: ['bow'] },
	sebastian: { hair: 'messy', color: 'black', clothes: 'purple' },
	shane: { hair: 'messy', color: 'purple', clothes: 'blue', extras: ['stubble'] },
	vincent: { hair: 'spiky', color: 'copper', clothes: 'mint' },
	willy: { hair: 'short', color: 'gray', clothes: 'navy', extras: ['hat', 'beard'], beard: 'gray' },
	wizard: { hair: 'long', color: 'violet', clothes: 'indigo', extras: ['beard', 'wizardhat'], beard: 'violet' },
};

const EYE = '#2b1a12';

function paintHairBehind(p: Painter, hair: Hair, color: string) {
	if (hair === 'long') p.oval(8, 6.6, 5.7, 5.4, color).box(2.4, 6, 11.2, 7.6, color);
	if (hair === 'bob') p.oval(8, 7, 5.9, 5.8, color).box(2.2, 7, 11.6, 3.6, color);
	if (hair === 'bun') p.oval(8, 2.4, 2.4, 2, color).oval(8, 6.4, 5.2, 4.6, color);
	if (hair === 'braid') p.oval(8, 6.4, 5.3, 4.8, color).box(11, 8, 2.8, 6, color);
	if (hair === 'curly') p.oval(4, 6, 3, 3.2, color).oval(12, 6, 3, 3.2, color).oval(8, 4, 4, 3, color).oval(3.8, 9.4, 2.4, 2.4, color).oval(12.2, 9.4, 2.4, 2.4, color);
	if (hair === 'messy') p.oval(8, 6.2, 5.8, 4.8, color).poly([2, 6, 1.4, 11, 4.4, 9], color).poly([14, 6, 14.6, 11, 11.6, 9], color);
	if (hair === 'short' || hair === 'spiky') p.oval(8, 6, 5.1, 4.4, color);
}

function paintHairInFront(p: Painter, hair: Hair, color: string) {
	if (hair === 'bald') return;
	p.poly([3.6, 7, 3.8, 3.8, 8, 2.4, 12.2, 3.8, 12.4, 7, 10.4, 5.2, 7, 5.6], color);
	if (hair === 'spiky') p.poly([3, 5, 3.6, 1.2, 6, 3, 8, 0.8, 10, 3, 12.6, 1.2, 13, 5], color);
	if (hair === 'messy') p.poly([4, 4, 5, 9, 7.4, 5], color).poly([3, 4, 5, 1, 8, 2.4, 11, 1, 13, 4], color);
}

function paintExtra(p: Painter, extra: Extra, face: Face) {
	const beard = PAINT[face.beard ?? 'gray'];
	if (extra === 'glasses') p.dots('#3d3743', 4, 7, 5, 6, 6, 6, 7, 7, 8, 7, 9, 6, 10, 6, 11, 7).dots('#e6f2f8', 5, 7, 10, 7).dots(EYE, 6, 7, 9, 7);
	if (extra === 'mustache') p.line(5, 9, 10, 9, beard).dots(beard, 5, 10, 10, 10);
	if (extra === 'beard') p.poly([3.8, 8, 5, 9.6, 11, 9.6, 12.2, 8, 11.6, 12, 8, 14, 4.4, 12], beard).line(7, 10, 8, 10, '#a5342f');
	if (extra === 'stubble') p.dots(mix(PAINT.skin, '#3d3743', 0.4), 5, 10, 7, 11, 9, 11, 10, 10, 6, 11, 8, 11);
	if (extra === 'cap') p.oval(8, 4.4, 5.4, 2.6, PAINT.brown).box(2.6, 4.4, 8, 1.6, PAINT.dark);
	if (extra === 'hat') p.box(4, 1.2, 8, 3.6, PAINT.sand).box(1.6, 4.4, 12.8, 1.6, PAINT.sand).box(4, 3.6, 8, 1, PAINT.brown);
	if (extra === 'wizardhat') p.poly([8.6, 0.6, 12, 5, 4, 5], PAINT.indigo).box(1.4, 4.4, 13.2, 1.7, PAINT.indigo).line(5, 4, 10, 4, PAINT.gold);
	if (extra === 'bow') p.dots(PAINT.rose, 10, 2, 11, 3, 12, 2, 10, 3, 12, 3, 10, 4, 12, 4);
	if (extra === 'leaf') p.dots(PAINT.red, 12, 2, 13, 1).dots(PAINT.cyan, 11, 1, 11, 2);
	if (extra === 'helmet') p.oval(8, 6, 5.6, 5, PAINT.copper).box(3, 6, 10, 6, PAINT.copper).box(4.4, 6.6, 7.2, 3, EYE).dots(PAINT.yellow, 6, 8, 9, 8).line(8, 1, 8, 4, PAINT.gold);
	if (extra === 'shadow') p.oval(8, 7, 5.6, 5.6, PAINT.black).oval(5.8, 7, 1.7, 1.9, PAINT.white).oval(10.2, 7, 1.7, 1.9, PAINT.white).dots(EYE, 5, 7, 10, 7);
}

const painted = new Map<string, Shape[]>();

export function paintFace(id: string): Shape[] {
	const known = painted.get(id);
	if (known) return known;
	const face: Face = FACES[id] ?? { hair: 'short', color: 'brown', clothes: 'blue' };
	const skin = PAINT[face.skin ?? 'skin'];
	const p = new Painter();
	paintHairBehind(p, face.hair, PAINT[face.color]);
	p.poly([1.6, 15.9, 3, 12.4, 6, 11.4, 10, 11.4, 13, 12.4, 14.4, 15.9], PAINT[face.clothes]);
	p.box(6.4, 10.4, 3.2, 2.4, mix(skin, '#6b3f1f', 0.25)).oval(8, 7.6, 4.4, 4.2, skin);
	p.dots(EYE, 6, 7, 6, 8, 9, 7, 9, 8).line(7, 10, 8, 10, mix(skin, '#a5342f', 0.6)).dots(mix(skin, '#e0608c', 0.4), 4, 9, 11, 9);
	paintHairInFront(p, face.hair, PAINT[face.color]);
	for (const extra of face.extras ?? []) paintExtra(p, extra, face);
	const picture = p.finish();
	painted.set(id, picture);
	return picture;
}
