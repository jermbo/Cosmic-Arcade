// The sound engine rests when nothing plays.
//
// A running AudioContext keeps the phone's sound hardware awake and runs every
// node in the graph (compressor, echo, filters), even in silence. So after a
// quiet spell the context is suspended, and the next sound wakes it.
//
// A sound asked for while it rests still plays: Web Audio keeps the plan, and
// the sound starts the moment the context is running again. A tap also wakes it
// (call heard() from the tap), so the sound of that tap is not late.

import { suspendContext, resumeContext } from './life.js';

const QUIET_MS = 20000;

/**
 * Watches an AudioContext. Call heard(seconds) each time a sound starts, with
 * how long it lasts. Returns { heard, resting }: resting is true while it rests.
 */
export function restWhenQuiet(ctx, { afterMs = QUIET_MS } = {}) {
	let timer = 0;
	let resting = false;

	const rest = () => {
		timer = 0;
		resting = true;
		suspendContext(ctx);
	};

	return {
		heard(seconds = 0) {
			if (resting) {
				resting = false;
				resumeContext(ctx);
			}
			clearTimeout(timer);
			timer = setTimeout(rest, seconds * 1000 + afterMs);
		},
		get resting() {
			return resting;
		},
	};
}
