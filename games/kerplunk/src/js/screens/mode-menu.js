// The menu of the title screen: three games, and then the modes of the game the player tapped.

import { MODES, modesOf, isPuzzleMode, isTimedMode } from '../rules/modes.js';
import { START_SPEEDS } from '../rules/rise/rise-levels.js';
import { save } from '../play/session.js';
import { audio } from '../audio/sound-player.js';
import { store } from '../app/storage.js';
import { $ } from '../app/dom.js';
import { starProgress } from './puzzle-screens.js';

/** The line icons, as SVG paths. */
const ICONS = {
	endless: 'M12 12c-2-3-3.5-4-5.5-4a4 4 0 0 0 0 8c2 0 3.5-1 5.5-4s3.5-4 5.5-4a4 4 0 0 1 0 8c-2 0-3.5-1-5.5-4z',
	timed: 'M4 13a8 8 0 1 0 16 0a8 8 0 1 0-16 0M12 8.5V13l3 2M9.5 2.5h5',
	puzzle: 'M10 7V5.5a2 2 0 1 1 4 0V7h5v4.5h-1.5a2 2 0 1 0 0 4H19V20H5v-4.5h1.5a2 2 0 1 0 0-4H5V7z',
	play: 'M8 5v14l11-7z',
	open: 'M9 5l7 7-7 7',
};

/** The games. board is a small picture of each one: a number is a block in that color, '.' is empty. */
const GAMES = [
	{ rules: 'colors', name: 'Kersplat', text: 'Match 3 of a color.', board: ['0031', '023.', '.2..', '....'] },
	{ rules: 'lines', name: 'Kerblam', text: 'Fill a line to clear it.', board: ['..2.', '1304', '..1.', '..3.'] },
	{ rules: 'rise', name: 'Kerfloat', text: 'Steer and fill rows.', board: ['31.0', '....', '..4.', '.444'] },
];
/** The block that the icon of each mode sits on. */
const MODE_COLORS = { endless: 3, timed: 0, puzzle: 2 };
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
	$('menu-head').hidden = !game;
	$('menu-game').textContent = game ? game.name : '';
	$('menu-board').innerHTML = game ? boardBlocks(game.board) : '';
	$('menu-list').innerHTML = (game ? modesOf(game.rules).map(modeCard) : GAMES.map(gameCard)).join('');
	$('start-speed').hidden = openedRules !== 'rise';
	showStartSpeed();
}

/** The speed that a new game of Kerfloat starts with. */
function showStartSpeed() {
	const { riseStart } = store.settings;
	document.querySelector(`input[name="rise-start"][value="${riseStart}"]`).checked = true;
	$('start-level').textContent = `(level ${START_SPEEDS[riseStart].level})`;
}

$('start-speed').addEventListener('change', (event) => {
	store.settings.riseStart = event.target.value;
	save();
	showStartSpeed();
	audio.ui();
});

function gameCard({ rules, name, text, board }) {
	const isNew = NEW_GAMES.includes(rules) && !hasPlayed(rules);
	return `<button class="menu-card" type="button" data-action="open-game" data-rules="${rules}">
		<span class="mini-board" aria-hidden="true">${boardBlocks(board)}</span>
		<span class="menu-card__words">
			<span class="menu-card__name">${name}${isNew ? ' <span class="menu-card__new">New</span>' : ''}</span>
			<span>${text}</span>
		</span>
		${endIcon(ICONS.open)}
	</button>`;
}

/** What the icon of a mode shows. */
function kindOf(mode) {
	if (isPuzzleMode(mode)) return 'puzzle';
	return isTimedMode(mode) ? 'timed' : 'endless';
}

function modeCard(mode) {
	const { name, text } = MODES[mode];
	const isPuzzle = isPuzzleMode(mode);
	const action = isPuzzle ? 'data-action="open-puzzles"' : `data-action="play" data-mode="${mode}"`;
	return `<button class="menu-card menu-card--mode" type="button" ${action}>
		${iconBlock(kindOf(mode))}
		<span class="menu-card__words">
			<span class="menu-card__name">${name}</span>
			<span>${text}</span>
		</span>
		${bestOfMode(mode)}
		${isPuzzle ? endIcon(ICONS.open) : endIcon(ICONS.play, 'title-icon--solid')}
	</button>`;
}

/** The blocks of a small board. Each one knows its row, because the rows rise in one after the other. */
function boardBlocks(rows) {
	const block = (mark, row) => (mark === '.' ? '<i></i>' : `<i class="mini-board__block" style="--row: ${row}; background-image: var(--tile-${mark})"></i>`);
	return rows.map((marks, row) => [...marks].map((mark) => block(mark, row)).join('')).join('');
}

function iconBlock(kind) {
	return `<span class="icon-block icon-block--${kind}" style="background-image: var(--tile-${MODE_COLORS[kind]})" aria-hidden="true">
		<svg class="icon-block__svg" viewBox="0 0 24 24"><path class="icon-block__outline" d="${ICONS[kind]}" /><path class="icon-block__line" d="${ICONS[kind]}" /></svg>
	</span>`;
}

const endIcon = (path, className = '') => `<svg class="title-icon menu-card__end ${className}" viewBox="0 0 24 24" aria-hidden="true"><path d="${path}" /></svg>`;

const hasPlayed = (rules) => modesOf(rules).some((mode) => store.best[mode] > 0) || (rules === 'lines' && Object.keys(store.puzzleStars).length > 0);

/** The best score at the right of a mode, or the stars of the puzzles. Nothing before the first game. */
function bestOfMode(mode) {
	if (isPuzzleMode(mode)) return `<span class="menu-card__best"><small>Stars</small>${starProgress()}</span>`;
	return store.best[mode] ? `<span class="menu-card__best"><small>Best</small>${store.best[mode].toLocaleString()}</span>` : '';
}
