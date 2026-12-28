// A tree with a deck around its trunk, and later a second tree behind it. The only way up is a ladder.
import { COBBLESTONE, disc, FRONT, outward, rim, roundRailing, stack, UPSIDE_DOWN, WOOD } from '../sample-kit.ts';
import type { Place, Sample } from '../sample-kit.ts';
import { RAMP } from '../../config/blocks.ts';
import type { Site } from '../site.ts';

/** The layer of the feet on the deck. */
const DECK = 7;
const LEAVES = DECK + 3;
const FRONT_TREE: Place = [0, 3];
const BACK_TREE: Place = [0, -9];

const TRUNK = 1;

/** Roots at the bottom and branches under the deck. Both are ramps against the trunk. */
function braces(site: Site, [cx, cy]: Place) {
	for (const place of [[cx - 2, cy], [cx + 2, cy], [cx, cy - 2], [cx, cy + 2]] as Place[]) {
		const toTrunk = (outward(place, [cx, cy]) + 2) % 4;
		site.put([...place, 0], site.block(RAMP, toTrunk));
		site.put([...place, DECK - 2], site.block(RAMP, toTrunk, UPSIDE_DOWN));
	}
}

function tree(site: Site, center: Place, radius: number) {
	stack(site, disc(TRUNK, center), 0, LEAVES + 2);
	braces(site, center);
	stack(site, disc(radius, center), DECK - 1);
	roundRailing(site, radius, DECK, center);
	stack(site, rim(radius, center), LEAVES);
	stack(site, disc(radius, center), LEAVES + 1);
	stack(site, disc(radius - 1, center), LEAVES + 2);
	stack(site, disc(TRUNK, center), LEAVES + 3);
}

export const treehouse: Sample = {
	id: 'treehouse',
	name: 'The Treehouse',
	group: 'Early',
	about: 'One ladder is the only way up. They arrive one at a time, head first, and your club is already there. The leaves keep birds off your head.',
	riff: 'Plant a third tree. Or move the ladder to the back, so they walk under you first.',
	size: 31,
	days: [
		{
			day: 7,
			note: 'One wood tree with a deck 7 blocks up, and a ladder at the front.',
			build(site) {
				site.material = WOOD;
				tree(site, FRONT_TREE, 4);
				const [x, y] = FRONT_TREE;
				// No railing here, so you can look down at the ladder.
				site.clear([x - 1, y + 4, DECK], [x + 1, y + 4, DECK + 1]);
				site.clear([x, y + 5, 0], [x, y + 5, DECK + 1]);
				site.fit('ladder', [x, y + 5, 0], [x, y + 5, DECK - 1]);
				site.fit('storage', [x - 3, y, DECK]);
				site.fit('bed', [x, y - 3, DECK]);
				site.fit('spikes', [x - 3, y + 6, 0], [x - 1, y + 7, 0]);
				site.fit('spikes', [x + 1, y + 6, 0], [x + 3, y + 7, 0]);
			},
			spots: [{ name: 'Next to the ladder', at: [1, 7, DECK] }],
		},
		{
			day: 14,
			note: 'Cobblestone trunks, and a second tree behind a bridge. If the first deck gets too full, walk back and fight on the bridge.',
			build(site) {
				site.material = WOOD;
				tree(site, BACK_TREE, 3);
				site.material = COBBLESTONE;
				for (const center of [FRONT_TREE, BACK_TREE]) stack(site, disc(TRUNK, center), 0, LEAVES);
				site.material = WOOD;
				const [x, front] = FRONT_TREE;
				site.clear([x, front - 3, DECK]);
				site.path([[x, front - 3, DECK], [x, BACK_TREE[1] + 3, DECK]]);
				site.fit('light', [x + 3, front + 1, DECK], [x + 3, front + 1, DECK], FRONT);
			},
			spots: [{ name: 'Next to the ladder', at: [1, 7, DECK] }, { name: 'Second tree', at: [1, -7, DECK] }],
		},
	],
};
