/** The words of each world. The engine folder holds how they look. */
import type { EndReason, WorldId } from './types.ts';

export interface WorldInfo {
	id: WorldId;
	name: string;
	about: string;
	/** What chases you. */
	chaser: string;
	endings: Record<EndReason, string>;
	zones: readonly [string, string, string];
}

export const WORLDS: Record<WorldId, WorldInfo> = {
	ring: {
		id: 'ring',
		name: 'The Ring',
		about: 'Surf the ice around a giant planet. The sunrise is right behind you.',
		chaser: 'Sunrise',
		endings: { caught: 'The sunrise caught you', fell: 'You fell through the ring', wall: 'You hit the ice' },
		zones: ['Pale Reach', 'The Graveyard', 'Ember Band'],
	},
	temple: {
		id: 'temple',
		name: 'The Temple',
		about: 'You took the relic. The guardian wants it back.',
		chaser: 'Guardian',
		endings: { caught: 'The guardian caught you', fell: 'You fell into the dark', wall: 'You missed the turn' },
		zones: ['High Halls', 'Hanging Garden', 'The Furnace'],
	},
};

export const WORLD_IDS: readonly WorldId[] = ['ring', 'temple'];
