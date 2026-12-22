// The title screen: the logo, the menu (see mode-menu.js), the version line, and the secret door to the labs.

import { VERSION } from '../app/version.js';
import { store } from '../app/storage.js';
import { $, replayAnimation } from '../app/dom.js';
import { app, view } from '../play/session.js';
import { drawBlock } from '../view/sprites/block-sprites.js';
import { onLooksChange, rollForGame } from '../looks/looks.js';
import { renderMenu } from './mode-menu.js';
import { audio } from '../audio/sound-player.js';
import { bindVersionDoor, secretKnock } from '../../kit/app-life/index.js';

// The logo: one long piece. Each letter of the name sits on a game block, drawn in the theme and
// block style in use, so the logo changes with the shop. The colors run through the five blocks.
const LOGO = 'KERPLUNK';
const TILE_PX = 104; // twice the largest tile, so the block stays sharp on a 2x screen

// Word-mark door: seven quick taps on the block logo opens the shape lab (same target players tap for the hop).
const LAB_PAGE = 'labs/shape-lab.html';

/** Draws the menu again, with the newest best scores. */
export const updateBestLabels = renderMenu;

let paintedLook = '';

/**
 * Puts the image of each block in a CSS variable, --tile-0 to --tile-4. The logo and the menu use them.
 * They are drawn again only when the look changes.
 */
function paintTiles() {
	const { theme, style } = view;
	const look = `${theme.id}|${style}|${theme.cornerRadius}|${theme.blocks.join()}`;
	if (paintedLook === look) return;
	paintedLook = look;
	theme.blocks.forEach((base, color) => {
		const canvas = document.createElement('canvas');
		canvas.width = canvas.height = TILE_PX;
		drawBlock(canvas.getContext('2d'), { style, color, size: TILE_PX, theme, base });
		app.style.setProperty(`--tile-${color}`, `url(${canvas.toDataURL()})`);
	});
}

export function buildLogo() {
	paintTiles();
	const box = $('logo-tiles');
	box.textContent = '';
	[...LOGO].forEach((letter, i) => {
		const tile = document.createElement('span');
		tile.className = 'logo__tile';
		tile.textContent = letter;
		tile.style.backgroundImage = `var(--tile-${i % view.theme.blocks.length})`;
		tile.style.setProperty('--i', i);
		box.append(tile);
	});
}

onLooksChange(() => view.sprites && buildLogo());

/** A tap on a logo tile: it hops and plays its note. With Random in use, it also rolls a new look. */
function tapTile(event) {
	const tile = event.target.closest('.logo__tile');
	if (!tile) return;
	audio.unlock();
	audio.tile(Number(tile.style.getPropertyValue('--i')));
	if (store.looks.theme === 'random') {
		rollForGame();
		return;
	}
	replayAnimation(tile, 'is-tapped');
}

export function initTitle() {
	const labDoor = secretKnock(() => {
		location.assign(new URL(LAB_PAGE, location.href).href);
	});
	const logo = document.querySelector('#screen-title .logo');
	logo.addEventListener('click', (event) => {
		tapTile(event);
		labDoor();
	});
	bindVersionDoor($('version-title'), VERSION);
	bindVersionDoor($('version-settings'), VERSION);
}
