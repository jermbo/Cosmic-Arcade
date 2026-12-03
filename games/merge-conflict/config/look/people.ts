// How each person looks, and which face stands for each job.
import type { CastId, ManagerId, WorkerId } from '../ids.ts';
import type { Face } from '../shapes.ts';

export const FACES: Record<CastId, Face> = {
	boss: { skin: 2, hair: 'flat', hairTone: 1, gear: 'mug', shirt: 'lead' },
	pip: { skin: 1, hair: 'tuft', hairTone: 2, gear: 'cap', shirt: 'intern' },
	gus: { skin: 3, hair: 'curls', hairTone: 1, gear: 'headphones', shirt: 'developer' },
	noor: { skin: 2, hair: 'bob', hairTone: 1, gear: 'glass', shirt: 'qa' },
	mara: { skin: 1, hair: 'long', hairTone: 3, gear: 'wizard', shirt: 'wizard' },
	bix: { skin: 2, hair: 'bun', hairTone: 2, gear: 'beret', shirt: 'designer' },
	bot: { skin: 1, hair: 'bald', hairTone: 1, gear: 'antenna', shirt: 'bot' },
	priya: { skin: 3, hair: 'long', hairTone: 1, gear: 'lanyard', shirt: 'lead' },
	otto: { skin: 1, hair: 'bald', hairTone: 2, gear: 'tie', shirt: 'lead' },
	mudge: { skin: 2, hair: 'flat', hairTone: 3, gear: 'moustache', shirt: 'qa' },
	juno: { skin: 3, hair: 'spikes', hairTone: 2, gear: 'mug', shirt: 'lead' },
	rhonda: { skin: 1, hair: 'bob', hairTone: 3, gear: 'pearls', shirt: 'money' },
	mum: { skin: 2, hair: 'curls', hairTone: 3, gear: 'none', shirt: 'designer' },
	kettle: { skin: 1, hair: 'bald', hairTone: 1, gear: 'antenna', shirt: 'money' },
};

export const WORKER_FACES: Record<WorkerId, CastId> = {
	intern: 'pip',
	developer: 'gus',
	qa: 'noor',
	wizard: 'mara',
	designer: 'bix',
	bot: 'bot',
};

export const MANAGER_FACES: Record<ManagerId, CastId> = {
	shipper: 'priya',
	exterminator: 'mudge',
	recruiter: 'otto',
	typist: 'juno',
};

/** Who sits at the desks on the title screen. */
export const TITLE_TEAM: CastId[] = ['pip', 'gus', 'boss', 'noor', 'bix'];

/** Who cheers on the IPO screen. */
export const IPO_TEAM: CastId[] = ['pip', 'gus', 'noor', 'boss', 'mara', 'bix', 'bot'];
