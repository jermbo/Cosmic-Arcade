// A tap on a power-up in the bar. Every game has one.

import { audio } from '../audio/sound-player.js';
import { state, view, canAct } from '../play/session.js';
import { playOf } from '../play/game-plays.js';
import { barButtonAt } from '../view/power-bar.js';

/** Uses the power-up under the point. Returns false when there is no chip there. */
export function tapChip(event, point) {
	const button = barButtonAt(view, point);
	if (button?.type !== 'chip') return false;
	event.preventDefault();
	if (canAct()) usePowerAt(button.index);
	return true;
}

/** Uses the power-up at this place in the bag. */
export function usePowerAt(index) {
	const kind = state.game.bag[index];
	if (!kind) return;
	audio.ui();
	playOf(state.game).usePower(kind);
}
