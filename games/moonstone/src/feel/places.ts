/**
 * The places. A place sets everything together: what you hear, how stones move, and what is behind the board.
 * Later places can be shop unlocks. The first one is what a new player gets.
 */
import type { MotionValues } from './motion-sets.ts';
import { MOTION_SETS } from './motion-sets.ts';
import type { SoundValues } from './sound-sets.ts';
import { SOUND_SETS } from './sound-sets.ts';

export const BACKDROPS = {
	temple: { label: 'Temple' },
	plain: { label: 'Plain' },
} satisfies Record<string, { label: string }>;
export type BackdropId = keyof typeof BACKDROPS;

export interface Place {
	id: string;
	name: string;
	text: string;
	sound: SoundValues;
	motion: MotionValues;
	backdrop: BackdropId;
}

export const PLACES: Place[] = [
	{
		id: 'moon-temple',
		name: 'Moon temple',
		text: 'Heavy stones, a low hum and wind. Only the moon and the moonstone sing.',
		sound: { hits: 'stones', music: 'air', instrument: 'singingBowl', match: 'single', chain: 'climb', mood: 'mystic', touch: 'stone', room: 'temple' },
		motion: { swap: 'heavy', clear: 'crumble', fall: 'stack', light: 'none', shake: 'deep', pace: 'normal' },
		backdrop: 'temple',
	},
	{ id: 'before', name: 'Before', text: 'The piano and the soft fades, to compare with.', sound: SOUND_SETS[0].values, motion: MOTION_SETS[0].values, backdrop: 'plain' },
];
