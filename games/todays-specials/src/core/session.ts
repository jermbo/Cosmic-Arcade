/** One session: Job, Explore, Cook, Present. Every function returns a new session. */
import type { Card } from './deck.ts';
import { urgencyFlips } from './tables.ts';

export const MAX_PLAYERS = 6;
export const COOK_SECONDS = 30;

export const JOB_KEYS = ['client', 'event', 'location', 'urgency'] as const;
export type JobKey = (typeof JOB_KEYS)[number];

/** The words the crew gives its client and place. The chalkboard remembers them. */
export interface JobNotes {
	client: string;
	event: string;
	location: string;
}

export interface Job {
	cards: Partial<Record<JobKey, Card>>;
	notes: JobNotes;
}

export type Step = 'job' | 'explore' | 'prep' | 'cook' | 'present' | 'name';
export type Canvas = 'screen' | 'paper';

export interface Session {
	id: string;
	/** ISO date and time. */
	started: string;
	/** The names of the people who play, one to six. */
	players: string[];
	step: Step;
	job: Job;
	explore: {
		/** Flips made so far. */
		used: number;
		/** The card on show, until the crew moves on. */
		current: Card | null;
		ingredients: number;
	};
	canvas: Canvas | null;
	cook: {
		/** Turns that are finished. */
		done: number;
		/** The card of the turn in progress. */
		current: Card | null;
		cards: Card[];
	};
	reaction: Card | null;
	reactionNote: string;
}

export function newSession(id: string, players: string[], now = new Date()): Session {
	const named = players.slice(0, MAX_PLAYERS).map((p, i) => p.trim() || `Cook ${i + 1}`);
	return {
		id,
		started: now.toISOString(),
		players: named.length ? named : ['Cook 1'],
		step: 'job',
		job: { cards: {}, notes: { client: '', event: '', location: '' } },
		explore: { used: 0, current: null, ingredients: 0 },
		canvas: null,
		cook: { done: 0, current: null, cards: [] },
		reaction: null,
		reactionNote: '',
	};
}

export const isSolo = (s: Session) => s.players.length === 1;

/** The next job flip to make, or null when the job card is full. */
export const nextJobKey = (s: Session): JobKey | null => JOB_KEYS.find((k) => !s.job.cards[k]) ?? null;

export function flipJob(s: Session, card: Card): Session {
	const key = nextJobKey(s);
	if (s.step !== 'job' || !key) return s;
	return { ...s, job: { ...s.job, cards: { ...s.job.cards, [key]: card } } };
}

export const noteJob = (s: Session, key: keyof JobNotes, text: string): Session => ({
	...s,
	job: { ...s.job, notes: { ...s.job.notes, [key]: text } },
});

export function startExplore(s: Session): Session {
	if (s.step !== 'job' || nextJobKey(s)) return s;
	return { ...s, step: 'explore' };
}

export const exploreTotal = (s: Session) => (s.job.cards.urgency ? urgencyFlips(s.job.cards.urgency) : 0);
export const exploreLeft = (s: Session) => Math.max(0, exploreTotal(s) - s.explore.used);

export function flipExplore(s: Session, card: Card): Session {
	if (s.step !== 'explore' || !exploreLeft(s)) return s;
	return { ...s, explore: { ...s.explore, used: s.explore.used + 1, current: card } };
}

export function addIngredient(s: Session, delta: 1 | -1): Session {
	if (s.step !== 'explore' && s.step !== 'prep') return s;
	const ingredients = Math.max(0, Math.min(99, s.explore.ingredients + delta));
	return { ...s, explore: { ...s.explore, ingredients } };
}

export function finishExplore(s: Session): Session {
	if (s.step !== 'explore' || exploreLeft(s)) return s;
	return { ...s, step: 'prep', explore: { ...s.explore, current: null } };
}

/** One cooking card for each ingredient. With none, there is still one, so there is a dish. */
export const cookTotal = (s: Session) => Math.max(1, s.explore.ingredients);

/** Players take turns, one ingredient at a time. */
export const cookPlayer = (s: Session, turn = s.cook.done) => s.players[turn % s.players.length];

export function startCooking(s: Session, canvas: Canvas): Session {
	if (s.step !== 'prep') return s;
	return { ...s, step: 'cook', canvas };
}

export function flipCook(s: Session, card: Card): Session {
	if (s.step !== 'cook' || s.cook.current) return s;
	return { ...s, cook: { ...s.cook, current: card } };
}

export function endTurn(s: Session): Session {
	const { current, cards, done } = s.cook;
	if (s.step !== 'cook' || !current) return s;
	const next: Session = { ...s, cook: { done: done + 1, current: null, cards: [...cards, current] } };
	return next.cook.done >= cookTotal(s) ? { ...next, step: 'present' } : next;
}

export function flipReaction(s: Session, card: Card): Session {
	if (s.step !== 'present' || s.reaction) return s;
	return { ...s, reaction: card };
}

export const noteReaction = (s: Session, text: string): Session => ({ ...s, reactionNote: text });

export function toNaming(s: Session): Session {
	if (s.step !== 'present' || !s.reaction) return s;
	return { ...s, step: 'name' };
}
