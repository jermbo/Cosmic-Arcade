import { BEATS, CHATTER, roundIndex, type Chatter, type Beat, type Trigger } from '#catalog';
import { pickOne } from './random.ts';
import type { GameEvent, GameState } from './types.ts';

/** The beats that are due after some events. It marks them as seen and puts mail in the inbox. */
export function dueBeats(game: GameState, events: GameEvent[]): Beat[] {
	const due = BEATS.filter((beat) => !game.seen.includes(beat.id) && isDue(game, beat.when, events));
	for (const beat of due) {
		game.seen.push(beat.id);
		if (beat.email) game.inbox.unshift({ beat: beat.id, read: false });
	}
	return due;
}

/** One idle chat line that fits the team, or null. */
export function idleLine(game: GameState): Chatter | null {
	const fits = CHATTER.filter(
		(line) => (line.round === undefined || roundIndex(line.round) <= game.round) && (line.needs ?? []).every((worker) => game.workers[worker] > 0),
	);
	return fits.length > 0 ? pickOne(game, fits) : null;
}

function isDue(game: GameState, trigger: Trigger, events: GameEvent[]): boolean {
	switch (trigger.on) {
		case 'start':
			return true;
		case 'round':
			return game.round >= roundIndex(trigger.round);
		case 'hire':
			return game.workers[trigger.worker] >= trigger.count;
		case 'launch':
			return game.products[trigger.product].level > 0;
		case 'level':
			return game.products[trigger.product].level >= trigger.level;
		case 'manager':
			return trigger.manager in game.managers;
		case 'firstBug':
			return events.some((event) => event.type === 'bugSpawned');
		case 'squashed':
			return game.stats.squashed >= trigger.count;
		case 'earned':
			return game.earned >= trigger.amount;
		case 'crowdedBugs':
			return game.bugs.length >= trigger.count;
	}
}
