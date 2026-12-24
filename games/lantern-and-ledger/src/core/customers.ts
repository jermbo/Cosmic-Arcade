/** Who comes to the shop at night, and what they ask for. Tune tastes here. */
import type { Tag } from './items.ts';

export interface Customer {
	name: string;
	likes: readonly Tag[];
	dislikes: readonly Tag[];
	/** How many times a price may be refused before they leave. */
	patience: number;
	/** What they ask for, in their own words. */
	asks: Partial<Record<Tag, string>>;
	/** What they say when a price is fine, doubtful or far too high. */
	replies: { pleased: string; unsure: string; insulted: string; thanks: string; leaves: string };
}

export const CUSTOMERS = {
	keeper: {
		name: 'The grave keeper',
		likes: ['light', 'sturdy'],
		dislikes: ['shiny'],
		patience: 3,
		asks: {
			light: 'The wind takes every light I leave out there. Have you one that holds?',
			sturdy: 'The ground is hard this month. I want something that does not break.',
			remedy: 'My hands have been cold for eleven years. Is there anything for that?',
		},
		replies: {
			pleased: 'He is already reaching for his purse.', unsure: 'He turns it over, slowly.', insulted: 'His eyes go to the door.',
			thanks: 'It will be looked after.', leaves: 'The dead are cheaper company.',
		},
	},
	knight: {
		name: 'The hedge knight',
		likes: ['sturdy'],
		dislikes: ['old', 'remedy'],
		patience: 2,
		asks: {
			sturdy: 'I have a lord to find and a road to walk. Something sturdy, if you have it.',
			shiny: 'They will not hire a knight who looks poor. I need a little shine.',
			light: 'I ride at night now. It is safer. I could use a light.',
		},
		replies: {
			pleased: 'She stands a little straighter.', unsure: 'She weighs it in one hand.', insulted: 'Her jaw sets.',
			thanks: 'You will hear of me. Or you will not.', leaves: 'I have been robbed on better roads.',
		},
	},
	collector: {
		name: 'The masked collector',
		likes: ['shiny', 'old'],
		dislikes: ['sturdy', 'remedy'],
		patience: 3,
		asks: {
			shiny: 'Show me something that remembers being admired.',
			old: 'I pay for age. Bring me a thing with nobody left to own it.',
			light: 'A lamp, please. One that has seen something it should not.',
		},
		replies: {
			pleased: 'The mask tilts, very slightly.', unsure: 'The mask is quite still.', insulted: 'The mask turns away.',
			thanks: 'It will have a room of its own.', leaves: 'How disappointing. Good night.',
		},
	},
	herbalist: {
		name: 'The herbalist',
		likes: ['remedy', 'old'],
		dislikes: ['sturdy'],
		patience: 3,
		asks: {
			remedy: 'There is fever in the low houses. Anything you have, please.',
			old: 'The old books name plants that I cannot find. Do you have writing?',
			shiny: 'My daughter marries in spring. She should own one pretty thing.',
		},
		replies: {
			pleased: 'She smiles before she can stop it.', unsure: 'She counts under her breath.', insulted: 'She sets it down again.',
			thanks: 'That will do some good.', leaves: 'I cannot feed anyone on that.',
		},
	},
} as const satisfies Record<string, Customer>;

export type CustomerId = keyof typeof CUSTOMERS;
export const CUSTOMER_IDS = Object.keys(CUSTOMERS) as CustomerId[];
export const customerOf = (id: CustomerId): Customer => CUSTOMERS[id];
