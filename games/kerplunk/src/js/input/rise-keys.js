// The keys of Kerfloat: ← → move · ↑ turn · Space or Enter send up · C hold · 1 2 3 use a power-up

import { steerPiece } from '../play/rise-play.js';
import { usePowerAt } from './power-bar-touch.js';

const CONTROLS = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'turn', ' ': 'up', Enter: 'up', c: 'hold', C: 'hold' };
const REPEATING = ['left', 'right']; // holding another key does not repeat it

export function pressRiseKey(event) {
	const control = CONTROLS[event.key];
	if (event.repeat && !REPEATING.includes(control)) return;
	if (control) steerPiece(control);
	else if ('123'.includes(event.key)) usePowerAt(Number(event.key) - 1);
}
