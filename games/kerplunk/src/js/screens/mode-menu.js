// The menu of the title screen: three games, and then the modes of the game the player tapped.

import { MODES, modesOf, isPuzzleMode } from '../rules/modes.js';
import { store } from '../app/storage.js';
import { $ } from '../app/dom.js';
import { starProgress } from './puzzle-screens.js';

/** The line icons, as SVG paths. */
const ICONS = {
	colors: 'M4 4h8v8H4zM12 4h8v8h-8zM12 12h8v8h-8z',
	lines: 'M12 2.5l2.3 5.6 5.9-2.3-2.4 5.9 4 .3-4 .3 2.4 5.9-5.9-2.3-2.3 5.6-2.3-5.6-5.9 2.3 2.4-5.9-4-.3 4-.3-2.4-5.9 5.9 2.3z',
	rise: 'M12 20V4M5 11l7-7 7 7',
	endless: 'M12 12c-2-3-3.5-4-5.5-4a4 4 0 0 0 0 8c2 0 3.5-1 5.5-4s3.5-4 5.5-4a4 4 0 0 1 0 8c-2 0-3.5-1-5.5-4z',
	timed: 'M4 13a8 8 0 1 0 16 0a8 8 0 1 0-16 0M12 8.5V13l3 2M9.5 2.5h5',
	puzzle: 'M10 7V5.5a2 2 0 1 1 4 0V7h5v4.5h-1.5a2 2 0 1 0 0 4H19V20H5v-4.5h1.5a2 2 0 1 0 0-4H5V7z',
	play: 'M8 5v14l11-7z',
	open: 'M9 5l7 7-7 7',
};

const GAMES = [
	{ rules: 'colors', name: 'Kersplat', text: 'Match colors on the ceiling.' },
	{ rules: 'lines', name: 'Kerblam', text: 'Fill a line to clear it.' },
	{ rules: 'rise', name: 'Kerfloat', text: 'Steer the floating pieces.' },
];
const NEW_GAMES = ['lines', 'rise']; // these say "New" until the player has a score in them

let openedRules = null; // the game whose modes are open, or null

/** The first mode of the open game, or null. "How to play" uses it to open the right guide. */
export const modeOfOpenGame = () => (openedRules ? modesOf(openedRules)[0] : null);

export function openGameModes(rules) {
	openedRules = rules;
	renderMenu();
	$('menu-back').focus({ preventScroll: true });
}

export function closeGameModes() {
	openedRules = null;
	renderMenu();
}

/** Draws the open part of the menu again, with the newest best scores. */
export function renderMenu() {
	const game = GAMES.find(({ rules }) => rules === openedRules);
	const bars = game ? modesOf(game.rules).map(modeBar) : GAMES.map(gameBar);
	$('menu-head').hidden = !game;
	$('menu-game').textContent = game ? game.name : '';
	$('mode-bars').style.setProperty('--mode-count', bars.length);
	$('mode-bars').innerHTML = bars.join('');
}

function gameBar({ rules, name, text }) {
	const isNew = NEW_GAMES.includes(rules) && !hasPlayed(rules);
	return bar({ rules, icon: ICONS[rules], name, text, tag: isNew ? 'New' : '', end: ICONS.open, action: `data-action="open-game" data-rules="${rules}"` });
}

function modeBar(mode) {
	const { rules, name, text, isTimed } = MODES[mode];
	const icon = isPuzzleMode(mode) ? ICONS.puzzle : isTimed ? ICONS.timed : ICONS.endless;
	const action = isPuzzleMode(mode) ? 'data-action="open-puzzles"' : `data-action="play" data-mode="${mode}"`;
	return bar({ rules, icon, name, text, best: bestText(mode), end: isPuzzleMode(mode) ? ICONS.open : ICONS.play, isSolid: !isPuzzleMode(mode), action });
}

const hasPlayed = (rules) => modesOf(rules).some((mode) => store.best[mode] > 0) || (rules === 'lines' && Object.keys(store.puzzleStars).length > 0);

function bestText(mode) {
	if (isPuzzleMode(mode)) return `★ ${starProgress()}`;
	return store.best[mode] ? `Best ${store.best[mode].toLocaleString()}` : '';
}

function bar({ rules, icon, name, text, tag = '', best = '', end, isSolid = false, action }) {
	return `<button class="mode-bar mode-bar--${rules}" type="button" ${action}>
		<svg class="title-icon mode-bar__icon" viewBox="0 0 24 24" aria-hidden="true"><path d="${icon}" /></svg>
		<span class="mode-bar__words">
			<span class="mode-bar__name">${name}${tag && ` <span class="mode-bar__new">${tag}</span>`}${best && ` <span class="mode-bar__best">${best}</span>`}</span>
			<span>${text}</span>
		</span>
		<span class="mode-bar__play" aria-hidden="true"><svg class="title-icon${isSolid ? ' title-icon--solid' : ''}" viewBox="0 0 24 24"><path d="${end}" /></svg></span>
	</button>`;
}
