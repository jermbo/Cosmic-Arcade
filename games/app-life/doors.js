// Secret doors on the title screen: quick taps open dev tools without cluttering the UI.

/** Taps in a row before the door opens. */
export const DOOR_TAPS = 7;
/** Milliseconds after the last tap before the count resets. */
export const DOOR_WINDOW_MS = 1500;

/**
 * Counts quick taps. `open` runs on the DOOR_TAPS-th tap in a row.
 * Use on the version line (perf overlay) or the word mark only, not mascots.
 */
export function secretKnock(open) {
	let taps = 0;
	let timer = 0;
	return () => {
		taps++;
		clearTimeout(timer);
		timer = setTimeout(() => (taps = 0), DOOR_WINDOW_MS);
		if (taps >= DOOR_TAPS) {
			taps = 0;
			open();
		}
	};
}