/**
 * The living chalkboard: one entry for each finished session, in this order.
 * After the last one it starts again, with new names and places.
 *
 * DRAFT TEXT. The owner reads, edits and approves these lines.
 * Voice: short sentences, no dashes. Imply, never explain. The sender is never named.
 *
 * Tokens come from earlier sessions: {client} {place} {dish}. {restaurant} is yours.
 * A "code" entry stays scrambled until CODE_WAIT more sessions are done.
 */

export type ChalkKind = 'special' | 'name' | 'warning' | 'code';

export interface ChalkLine {
	kind: ChalkKind;
	text: string;
}

export const CODE_WAIT = 3;

export const CHALK: ChalkLine[] = [
	{ kind: 'special', text: '{dish}, again. Someone far from here asked for it.' },
	{ kind: 'warning', text: 'Do not seat anyone at table four until it stops humming.' },
	{ kind: 'name', text: '{client} says thank you. Not for the food.' },
	{ kind: 'special', text: 'Bake bread for a door that has not opened yet.' },
	{ kind: 'warning', text: 'If you see {place} again, do not unpack.' },
	{ kind: 'code', text: 'The next stop already knows your names.' },
	{ kind: 'name', text: 'Ask about the second chair.' },
	{ kind: 'special', text: '{dish}, the way you meant to make it.' },
	{ kind: 'warning', text: 'Someone has been tasting from the pot. Count the spoons.' },
	{ kind: 'name', text: '{client} kept the napkin. There was writing on it. Not yours.' },
	{ kind: 'special', text: 'Soup of the day: weather from {place}.' },
	{ kind: 'code', text: 'Someone still sets a place for {dish}.' },
	{ kind: 'warning', text: 'The pantry is one shelf deeper than yesterday.' },
	{ kind: 'name', text: 'A table for one. The name is blank. They are always early.' },
	{ kind: 'special', text: 'Pack a second helping for whoever you left at {place}.' },
	{ kind: 'warning', text: 'Lock the back door. If it knocks twice, knock back.' },
	{ kind: 'name', text: '{client} is looking for you. Be somewhere else for now.' },
	{ kind: 'code', text: 'The route is not random. Draw it and look.' },
	{ kind: 'special', text: 'Make something warm. Someone is on the way home.' },
	{ kind: 'warning', text: 'The clock over the stove is right. Everything else is late.' },
	{ kind: 'name', text: 'A recipe card is signed {restaurant}. Nobody signed it.' },
	{ kind: 'special', text: '{dish} for {client}. They will not know it. Serve it anyway.' },
	{ kind: 'warning', text: 'When the chalk runs out, do not buy more.' },
	{ kind: 'code', text: 'You were never lost. You were being sent.' },
];
