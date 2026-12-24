/** Who still walks the ruin, and what they do. Tune fights here. */

export type MoveKind = 'hit' | 'heavy' | 'brace' | 'douse' | 'mend';

export interface Move {
	kind: MoveKind;
	/** Damage, oil or health, by kind. */
	strength: number;
	/** What the player sees before it happens. */
	sign: string;
}

export interface Monster {
	name: string;
	health: number;
	moves: readonly Move[];
}

export const MONSTERS = {
	hollow: {
		name: 'The Hollow',
		health: 17,
		moves: [
			{ kind: 'hit', strength: 3, sign: 'The blade turns toward you.' },
			{ kind: 'heavy', strength: 9, sign: 'It lifts the sword high.' },
			{ kind: 'brace', strength: 0, sign: 'It sets its feet and waits.' },
		],
	},
	bearer: {
		name: 'The Bearer',
		health: 13,
		moves: [
			{ kind: 'hit', strength: 3, sign: 'A long hand reaches out.' },
			{ kind: 'douse', strength: 12, sign: 'It breathes in. Your flame leans.' },
			{ kind: 'heavy', strength: 7, sign: 'It swings the dead lantern back.' },
		],
	},
	rootbound: {
		name: 'The Rootbound',
		health: 23,
		moves: [
			{ kind: 'hit', strength: 3, sign: 'Roots curl along the floor.' },
			{ kind: 'heavy', strength: 8, sign: 'Both arms rise, creaking.' },
			{ kind: 'mend', strength: 5, sign: 'It sinks its roots into the stone.' },
		],
	},
} as const satisfies Record<string, Monster>;

export type MonsterId = keyof typeof MONSTERS;
export const MONSTER_IDS = Object.keys(MONSTERS) as MonsterId[];
export const monsterOf = (id: MonsterId): Monster => MONSTERS[id];
