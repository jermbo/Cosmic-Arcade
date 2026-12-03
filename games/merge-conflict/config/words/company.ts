// Company names, titles and the invented giants. The value of each giant is in progression/giants.ts.
import type { GiantId } from '../ids.ts';

/** Names that the title screen offers for a new company. */
export const NAME_IDEAS = [
	'Blobfish Labs', 'Sturdy Noodle', 'Perhaps Systems', 'Moth & Modem', 'Lukewarm AI', 'Gravy Cloud',
	'Pocket Thunder', 'Wobble Works', 'Fine Probably Inc', 'Turnip Dynamics', 'Quiet Kazoo', 'Soft Launch Co',
];

/** What the company is called after each IPO. The last name repeats. */
export const TIERS = ['Startup', 'Public Company', 'Conglomerate', 'Tech Giant'];

export const GIANT_WORDS: Record<GiantId, { name: string; motto: string }> = {
	omnivast: { name: 'Omnivast', motto: 'We already know.' },
	gullet: { name: 'Gullet', motto: 'Everything goes in.' },
	panopli: { name: 'Panopli', motto: 'One account for your whole life, sorry.' },
	mungo: { name: 'Mungo Systems', motto: 'Printers, mostly.' },
	brightsludge: { name: 'Brightsludge', motto: 'Join the funnel.' },
	ferretly: { name: 'Ferretly', motto: 'We go in the gaps.' },
	beigeHeron: { name: 'Beige Heron', motto: 'Quietly enterprise.' },
	toast: { name: 'Toast Protocol', motto: 'Still in beta.' },
	dave: { name: 'Dave', motto: 'Dave.' },
};
