// The zombie that walks the route when the player presses "Watch".
const STEPS_PER_SECOND = 7;
/** It stays at the end for a moment. */
const WAIT_MS = 900;

/** The place on the route: 2.5 is halfway from the third cell to the fourth. Null when nobody walks. */
let at = $state<number | null>(null);
let frame = 0;
let timer = 0;

function stop() {
	cancelAnimationFrame(frame);
	clearTimeout(timer);
	at = null;
}

export const walker = {
	get at(): number | null {
		return at;
	},
	/** Walks along this many cells. */
	start(cells: number) {
		stop();
		const start = performance.now();
		const walk = (now: number) => {
			at = Math.min(cells - 1, Math.max(0, ((now - start) / 1000) * STEPS_PER_SECOND));
			if (at < cells - 1) frame = requestAnimationFrame(walk);
			else timer = window.setTimeout(stop, WAIT_MS);
		};
		at = 0;
		frame = requestAnimationFrame(walk);
	},
	stop,
};
