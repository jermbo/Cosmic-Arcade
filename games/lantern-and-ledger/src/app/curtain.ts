/** The dark between two places. */
const CLOSE_SECONDS = 0.32;
const OPEN_SECONDS = 0.7;

export interface Curtain {
	/** Goes dark, makes the change while nobody can see it, and gets light again. */
	drop(change: () => void): void;
	/** Dark at once, for when the phone itself changes shape. */
	cut(): void;
	/** Returns how dark it is, from 0 to 1. */
	update(seconds: number): number;
	readonly isMoving: boolean;
	/** A change of place is on its way. */
	readonly isClosing: boolean;
}

export function createCurtain(): Curtain {
	let shade = 1;
	const changes: (() => void)[] = [];
	return {
		drop: (change) => { changes.push(change); },
		cut: () => { shade = 1; },
		get isMoving() { return shade > 0 || changes.length > 0; },
		get isClosing() { return changes.length > 0; },
		update(seconds) {
			if (!changes.length) return (shade = Math.max(0, shade - seconds / OPEN_SECONDS));
			shade = Math.min(1, shade + seconds / CLOSE_SECONDS);
			if (shade === 1) for (const change of changes.splice(0)) change();
			return shade;
		},
	};
}
