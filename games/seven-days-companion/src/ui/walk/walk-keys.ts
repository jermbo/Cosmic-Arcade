// The keys of walk mode. The arrows are for a hand without a mouse: up and down walk, left and right turn.
import type { Walker } from '../../scene/walker.ts';

/** To the right and forward. */
const WAYS: Record<string, [number, number]> = { w: [0, 1], arrowup: [0, 1], s: [0, -1], arrowdown: [0, -1], a: [-1, 0], d: [1, 0] };
const TURNS: Record<string, number> = { arrowleft: -1, arrowright: 1 };
/** Radians for each second. */
const TURN_SPEED = 2.2;

export interface WalkKey {
	keys: string[];
	text: string;
}

/** The first ones are also on the screen when a walk starts. */
export const WALK_KEYS: WalkKey[] = [
	{ keys: ['W', 'A', 'S', 'D'], text: 'walk' },
	{ keys: ['Shift'], text: 'run' },
	{ keys: ['Space'], text: 'jump' },
	{ keys: ['C'], text: 'duck' },
	{ keys: ['E'], text: 'door' },
	{ keys: ['G'], text: 'step out' },
];
export const MORE_KEYS: WalkKey[] = [
	{ keys: ['Click'], text: 'open or close a door too' },
	{ keys: ['←', '→'], text: 'turn without a mouse' },
	{ keys: ['Esc'], text: 'pause' },
];

export interface WalkKeyEvents {
	isPaused: () => boolean;
	pause: () => void;
	stepOut: () => void;
}

export function listenToWalkKeys(walker: Walker, { isPaused, pause, stepOut }: WalkKeyEvents): () => void {
	const end = new AbortController();
	const { signal } = end;
	const held = new Set<string>();
	const sumOf = (amountOf: (key: string) => number) => Math.sign([...held].reduce((sum, key) => sum + amountOf(key), 0));

	function go() {
		walker.go(sumOf((key) => WAYS[key]?.[0] ?? 0), sumOf((key) => WAYS[key]?.[1] ?? 0));
		walker.spin('keys', sumOf((key) => TURNS[key] ?? 0) * TURN_SPEED, 0);
	}

	function letGo() {
		held.clear();
		walker.letGo();
	}

	const PRESSES: Record<string, () => void> = { ' ': () => walker.jump(true), c: () => walker.duck(true), e: () => walker.useDoor() };

	function down(event: KeyboardEvent) {
		// A Mac does not tell that a key goes up while ⌘ is down.
		if (event.ctrlKey || event.metaKey || event.altKey) return letGo();
		const key = event.key.toLowerCase();
		if (key === 'g' || (key === 'escape' && isPaused())) return event.repeat ? undefined : stepOut();
		if (key === 'escape') {
			letGo();
			return pause();
		}
		// In the pause, the keys are for its buttons.
		if (isPaused()) return;
		walker.run(event.shiftKey);
		if (WAYS[key] || TURNS[key]) {
			held.add(key);
			go();
		} else if (PRESSES[key]) {
			if (!event.repeat) PRESSES[key]();
		} else return;
		event.preventDefault();
	}

	function up(event: KeyboardEvent) {
		const key = event.key.toLowerCase();
		if (key === ' ') walker.jump(false);
		if (key === 'c') walker.duck(false);
		if (key === 'shift') walker.run(false);
		if (held.delete(key)) go();
	}

	addEventListener('keydown', down, { signal });
	addEventListener('keyup', up, { signal });
	addEventListener('blur', letGo, { signal });
	return () => end.abort();
}
