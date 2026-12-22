// The title screen: the logo, the best scores, the version line, and the secret door to the labs.

import { VERSION } from '../app/version.js';
import { MODE_IDS } from '../rules/modes.js';
import { store } from '../app/storage.js';
import { $, replayAnimation } from '../app/dom.js';
import { view } from '../play/session.js';
import { drawBlock } from '../view/sprites/block-sprites.js';
import { onLooksChange, rollForGame } from '../looks/looks.js';
import { audio } from '../audio/sound-player.js';
import { bindVersionDoor, secretKnock } from '../../kit/app-life/index.js';

// The logo: one long piece. Each letter of the name sits on a game block, drawn in the theme and
// block style in use, so the logo changes with the shop. The colors run through the five blocks.
const LOGO = 'KERPLUNK';
const LOGO_BLOCK_PX = 104; // twice the largest tile, so the block stays sharp on a 2x screen

// Word-mark door: seven quick taps on the block logo opens the shape lab (same target players tap for the hop).
const LAB_PAGE = 'labs/shape-lab.html';

/** Shows the best score of each mode, if there is one. Lines and Rise say "New" until they have one. */
export function updateBestLabels() {
	for (const mode of MODE_IDS) {
		const best = store.best[mode];
		$(`best-${mode}`).hidden = !best;
		$(`best-${mode}`).textContent = `Best ${best.toLocaleString()}`;
		const newTag = $(`new-${mode}`);
		if (newTag) newTag.hidden = Boolean(best);
	}
}

let logoImages = { key: '', urls: [] };

/** The block image of each color, as data URLs. They are drawn again only when the look changes. */
function logoBlockUrls() {
	const { theme, style } = view;
	const key = `${theme.id}|${style}|${theme.blocks.join()}`;
	if (logoImages.key === key) return logoImages.urls;
	const urls = theme.blocks.map((base, color) => {
		const canvas = document.createElement('canvas');
		canvas.width = canvas.height = LOGO_BLOCK_PX;
		drawBlock(canvas.getContext('2d'), { style, color, size: LOGO_BLOCK_PX, theme, base });
		return canvas.toDataURL();
	});
	logoImages = { key, urls };
	return urls;
}

export function buildLogo() {
	const box = $('logo-tiles');
	box.textContent = '';
	const urls = logoBlockUrls();
	[...LOGO].forEach((letter, i) => {
		const tile = document.createElement('span');
		tile.className = 'logo__tile';
		tile.textContent = letter;
		tile.style.backgroundImage = `url(${urls[i % urls.length]})`;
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
