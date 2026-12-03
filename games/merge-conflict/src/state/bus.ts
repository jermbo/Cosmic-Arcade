import type { GameEvent } from '../game/types.ts';

// What happened in the game, for the parts that make noise and motion.

type Listener = (event: GameEvent) => void;

const listeners = new Set<Listener>();

export function onGameEvent(listener: Listener): () => void {
	listeners.add(listener);
	return () => listeners.delete(listener);
}

export function publish(events: GameEvent[]): void {
	for (const event of events) {
		for (const listener of listeners) listener(event);
	}
}
