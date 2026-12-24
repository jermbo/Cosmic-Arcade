/** Shows what the rules decided: moves the picture, plays the sound, and leaves time to read it. */
import type { Run, RunEvent } from '../core/run.ts';
import type { CueName } from '../sound/cues.ts';
import type { Sound } from '../sound/sound.ts';
import type { Ruin } from '../world/ruin.ts';

type Show = (event: never, ruin: Ruin, run: Run) => void;

interface Act {
	cue?: CueName;
	show?: Show;
	/** How long to wait before the next event, in milliseconds. */
	hold?: number;
}

type Of<Kind extends RunEvent['kind']> = Extract<RunEvent, { kind: Kind }>;

const ACTS: Record<RunEvent['kind'], Act> = {
	turned: { cue: 'turn' },
	stepped: { cue: 'step', show: (_, ruin) => ruin.walk() },
	blocked: { cue: 'bump', show: (_, ruin) => ruin.bump() },
	foundDoor: { cue: 'stoneDoor', show: (_, ruin, run) => ruin.openDoor(run.heading), hold: 500 },
	foundNothing: { cue: 'search', show: (_, ruin) => ruin.bump(), hold: 250 },
	prayed: { cue: 'pray', show: (_, ruin) => ruin.pray(), hold: 500 },
	opened: { cue: 'chest', show: (_, ruin) => ruin.openChest(), hold: 520 },
	found: { cue: 'find', show: ({ item }: Of<'found'>, ruin) => ruin.showFind(item), hold: 850 },
	full: { hold: 100 },
	met: { cue: 'meet', hold: 700 },
	struck: { show: ({ isBig }: Of<'struck'>, ruin) => ruin.foeIsHit(Boolean(isBig)), hold: 520 },
	hurt: { show: ({ amount }: Of<'hurt'>, ruin) => ruin.foeStrikes(amount), hold: 560 },
	doused: { cue: 'douse', show: (_, ruin) => ruin.foeStrikes(2), hold: 700 },
	mended: { cue: 'mend', hold: 550 },
	braced: { hold: 350 },
	guarded: { cue: 'guard', hold: 220 },
	flared: { cue: 'flare', show: (_, ruin) => { ruin.flare(); ruin.foeIsHit(false); }, hold: 750 },
	drank: { cue: 'drink', hold: 500 },
	won: { cue: 'fall', show: (_, ruin) => ruin.foeFalls(), hold: 800 },
	retreated: { cue: 'step', show: (_, ruin) => ruin.walk(), hold: 300 },
	ended: { hold: 700 },
};

function cueFor(event: RunEvent): CueName | undefined {
	if (event.kind === 'struck') return event.isBig ? 'bigStrike' : 'strike';
	if (event.kind === 'hurt') return event.amount > 2 ? 'hurt' : 'blocked';
	return ACTS[event.kind].cue;
}

const pause = (ms: number) => new Promise((done) => { setTimeout(done, ms); });

interface Stagehands {
	ruin: Ruin;
	sound: Sound;
	say: (event: RunEvent) => void;
}

/** Plays the events one after the other. A last event does not hold up the player for long. */
export async function perform(events: RunEvent[], run: Run, { ruin, sound, say }: Stagehands) {
	for (const [place, event] of events.entries()) {
		const { show, hold = 0 } = ACTS[event.kind];
		(show as ((event: RunEvent, ruin: Ruin, run: Run) => void) | undefined)?.(event, ruin, run);
		const cue = cueFor(event);
		if (cue) sound.cue(cue);
		say(event);
		const isLast = place === events.length - 1;
		if (hold) await pause(isLast ? Math.min(hold, 420) : hold);
	}
}
