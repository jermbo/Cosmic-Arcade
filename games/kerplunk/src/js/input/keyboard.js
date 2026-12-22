// The keyboard: pause, and the keys of the game in play (tray-keys.js or rise-keys.js).
// Esc or P pause

import { $ } from '../app/dom.js';
import { state, canAct } from '../play/session.js';
import { playOf } from '../play/game-plays.js';
import { pause, resume } from '../play/game-flow.js';
import { pressTrayKey } from './tray-keys.js';
import { pressRiseKey } from './rise-keys.js';

const GAME_KEYS = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' ', 'Enter', 'Tab', '1', '2', '3', 'c', 'C'];
const PAUSE_KEYS = ['Escape', 'p', 'P'];

document.addEventListener('keydown', (event) => {
	if (PAUSE_KEYS.includes(event.key)) {
		togglePause(event);
		return;
	}
	if (state.screen !== 'playing' || state.paused) return;
	if (!GAME_KEYS.includes(event.key) || event.ctrlKey || event.metaKey) return;
	event.preventDefault();
	// A focused button would also take the key, so the focus leaves it.
	if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
	if (!canAct() || state.power) return;
	if (playOf(state.game).hasTray) pressTrayKey(event);
	else pressRiseKey(event);
});

function togglePause(event) {
	if (state.screen !== 'playing') return;
	if (state.paused && !$('screen-pause').hidden) resume();
	else pause();
	event.preventDefault();
}
