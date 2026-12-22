// The tutorial: pages of text, each with a small moving picture. The words are in tutorial-pages.js.
// The first game of a mode shows only the guide of that mode. From the title, the player can pick a guide.

import { store } from '../../app/storage.js';
import { $, showModal, hideModals, prefersStillness } from '../../app/dom.js';
import { state, save } from '../../play/session.js';
import { syncSettings } from '../settings-screen.js';
import { GUIDES, guideOf } from './tutorial-pages.js';

const PICTURE_WIDTH = 220;
const PICTURE_HEIGHT = 150;
const STILL_PICTURE_TIME = 1.4; // with reduced motion, each picture shows this moment
let guide = 'colors'; // which guide is open
let pageIndex = 0;
let pictureFrame = 0;

/** True when the player has seen the guide of this mode. */
export const hasSeenGuide = (mode) => store.guidesSeen.includes(guideOf(mode));

/** Opens the guide of a mode. */
export function openTutorial(mode = state.mode) {
	state.modalReturn = returnScreen();
	$('tutorial-guides').hidden = Boolean(state.afterTutorial);
	pickGuide(guideOf(mode));
	$('screen-title').hidden = true;
	showModal('screen-tutorial');
	renderPage(); // the picture runs only while the screen is open
}

function pickGuide(name) {
	guide = name;
	pageIndex = 0;
	// The puzzle guide has no button of its own: it is a part of Lines.
	document.querySelector(`input[name="guide"][value="${name === 'puzzle' ? 'lines' : name}"]`).checked = true;
	renderPage();
}

$('tutorial-guides').addEventListener('change', (event) => pickGuide(event.target.value));

/** Where the tutorial goes back to when it closes. */
function returnScreen() {
	if (!$('screen-settings').hidden) return 'screen-settings';
	return state.screen === 'title' ? 'title' : 'screen-pause';
}

/** Goes `delta` pages on. Past the last page, the tutorial closes. */
export function tutorialStep(delta) {
	pageIndex += delta;
	if (pageIndex >= GUIDES[guide].length) closeTutorial();
	else renderPage();
}

export function closeTutorial() {
	if (!store.guidesSeen.includes(guide)) store.guidesSeen.push(guide);
	save();
	const next = state.afterTutorial;
	state.afterTutorial = null;
	if (next) return next();
	if (state.modalReturn === 'title') {
		hideModals();
		$('screen-title').hidden = false;
		return;
	}
	if (state.modalReturn === 'screen-settings') syncSettings();
	showModal(state.modalReturn);
}

function renderPage() {
	const page = GUIDES[guide][pageIndex];
	const box = $('tutorial');
	box.innerHTML = `<canvas class="tutorial__picture"></canvas><h3 class="tutorial__title">${page.title}</h3><p class="tutorial__text">${page.text}</p>`;
	hideKeysOnTouchScreens(box);
	animatePicture(pictureContext(box.querySelector('canvas')), page.draw);
	$('tutorial-dots').innerHTML = GUIDES[guide].map((_, i) => `<span class="tutorial__dot ${i === pageIndex ? 'is-on' : ''}"></span>`).join('');
	$('tutorial-next').textContent = nextLabel();
}

function nextLabel() {
	if (pageIndex < GUIDES[guide].length - 1) return 'Next';
	return state.afterTutorial ? "Let's play" : 'Done';
}

/** The keyboard line (and the line break before it) only shows with a mouse. */
function hideKeysOnTouchScreens(box) {
	const keys = box.querySelector('.tutorial__keys');
	if (!keys || window.matchMedia('(pointer: fine)').matches) return;
	keys.previousElementSibling.remove();
	keys.remove();
}

function pictureContext(canvas) {
	const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
	canvas.width = PICTURE_WIDTH * pixelRatio;
	canvas.height = PICTURE_HEIGHT * pixelRatio;
	const ctx = canvas.getContext('2d');
	ctx.scale(pixelRatio, pixelRatio);
	return ctx;
}

/** Draws the picture of the page each frame while the tutorial is open. With reduced motion, one still frame. */
function animatePicture(ctx, draw) {
	cancelAnimationFrame(pictureFrame);
	const still = prefersStillness();
	const start = performance.now();
	const frame = (now) => {
		if ($('screen-tutorial').hidden) return;
		ctx.clearRect(0, 0, PICTURE_WIDTH, PICTURE_HEIGHT);
		draw(ctx, still ? STILL_PICTURE_TIME : (now - start) / 1000);
		if (!still) pictureFrame = requestAnimationFrame(frame);
	};
	frame(start);
}
