// A house to live in and a deck to fight on. They are two buildings, so a bad night costs you only the deck.
import { COBBLESTONE, CONCRETE, cornersOf, FRONT, grow, hipRoof, LEFT, railing, RIGHT, square, stack, WINDOW, WOOD } from '../sample-kit.ts';
import type { Sample } from '../sample-kit.ts';
import { POLE } from '../../config/blocks.ts';

const HOUSE = { x0: -4, y0: -13, x1: 4, y1: -7 };
const DECK = square(2, [0, 2]);
/** The layer of the feet on the deck. */
const TOP = 5;
/** A zombie cannot get on a ladder that starts this high. You can jump to it. */
const LADDER_START = 2;

export const porch: Sample = {
	id: 'porch',
	name: 'Home and horde deck',
	group: 'Early',
	about: 'Sleep in one building and fight in another. A bad night costs you a few blocks of the deck, and never your storage or your bed.',
	riff: 'Swap the deck for any other sample, and keep the house. Or build two decks, and use the one that is still whole.',
	size: 31,
	days: [
		{
			day: 7,
			note: 'A small wood house, and a deck with one ramp. Your own ladder is at the back of the deck. It starts 2 blocks up, so only you can use it.',
			build(site) {
				site.material = WOOD;
				site.walls([HOUSE.x0, HOUSE.y0, 0], [HOUSE.x1, HOUSE.y1, 2]);
				hipRoof(site, grow(HOUSE, 1), 3);
				for (const x of [-2, 2]) site.put([x, HOUSE.y1, 1], site.block(WINDOW, FRONT));
				for (const y of [-11, -9]) {
					site.put([HOUSE.x0, y, 1], site.block(WINDOW, LEFT));
					site.put([HOUSE.x1, y, 1], site.block(WINDOW, RIGHT));
				}
				site.clear([0, HOUSE.y1, 0], [0, HOUSE.y1, 1]);
				site.fit('door', [0, HOUSE.y1, 0], [0, HOUSE.y1, 1]);
				site.fit('bed', [-3, -12, 0]);
				site.fit('storage', [-1, -12, 0], [0, -12, 0]);
				site.fit('workstation', [3, -12, 0]);
				site.material = COBBLESTONE;
				site.fill([3, -10, 0], [3, -10, 7]);

				site.material = WOOD;
				site.fill([DECK.x0, DECK.y0, TOP - 1], [DECK.x1, DECK.y1, TOP - 1]);
				stack(site, cornersOf(DECK), 0, TOP - 2);
				railing(site, DECK, TOP);
				site.path([[0, 14, 0], [0, DECK.y1 + 1, TOP], [0, DECK.y1, TOP]]);
				site.clear([0, DECK.y0, TOP]);
				site.clear([0, DECK.y0 - 1, 0], [0, DECK.y0 - 1, TOP]);
				site.fit('ladder', [0, DECK.y0 - 1, LADDER_START], [0, DECK.y0 - 1, TOP - 1], FRONT);
			},
			spots: [{ name: 'Deck', at: [0, 2, TOP] }],
		},
		{
			day: 14,
			note: 'All the good material goes into the deck: concrete, plates around the legs, and a roof. The house stays wood, because no zombie looks at it.',
			build(site) {
				site.upgrade(CONCRETE, ([, y]) => y > HOUSE.y1 + 2);
				for (const place of cornersOf(DECK)) site.wrap([...place, 0]);
				stack(site, cornersOf(DECK), TOP, TOP + 2, () => site.block(POLE));
				hipRoof(site, grow(DECK, 1), TOP + 3);
				site.fit('spikes', [-2, 7, 0], [2, 11, 0]);
				site.fit('light', [-1, DECK.y0, TOP]);
			},
			spots: [{ name: 'Deck', at: [0, 2, TOP] }],
		},
	],
};
