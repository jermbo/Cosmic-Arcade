/** Puts the parts together, and draws a frame when something moves. */
import './style.css';
import { bindVersionDoor, frameLoop, onIdle } from '@arcade/app-life';
import { version } from '../package.json';
import { connectControls } from './app/controls.ts';
import { createCurtain } from './app/curtain.ts';
import { createGame } from './app/game.ts';
import { readSave } from './app/save.ts';
import { watchFold, type FoldState, type Seam } from './fold/fold.ts';
import { createSound } from './sound/sound.ts';
import { createLook } from './view/look.ts';
import { createStage } from './view/stage.ts';
import { createItemMaker, drawItemPictures } from './world/item-models.ts';
import { flicker } from './world/lantern.ts';
import { createMaterials } from './world/materials.ts';
import { createRuin } from './world/ruin.ts';
import { createShop } from './world/shop.ts';

const AMBIENT_FPS = 30;
/** The flame keeps moving for a while after the last touch. Then the phone may rest. */
const REST_AFTER_IDLE_MS = 60_000;
const SEAM_NAMES: Record<Seam, string> = { none: 'one part', row: 'top and bottom', column: 'left and right' };

const find = <Kind extends HTMLElement>(selector: string) => document.querySelector<Kind>(selector)!;
const device = find('.device');
const canvas = find<HTMLCanvasElement>('.view__canvas');
const panel = find('.panel');
const table = find('.table');
const line = find('.view__line');

const save = readSave();
const stage = createStage(canvas);
const materials = createMaterials(stage.renderer);
const makeItem = createItemMaker(materials);
const pictures = drawItemPictures(stage.renderer, makeItem);
const places = { ruin: createRuin(materials, makeItem), shop: createShop(materials, makeItem) };
const curtain = createCurtain();
const sound = createSound(save.settings);
const look = createLook(canvas, () => { if (game.mode === 'ruin' && !game.isFighting) game.command('forward'); });
let shown: keyof typeof places = 'ruin';

// --- The table -----------------------------------------------------------------

/** Puts a page on the table, and gives the focus back to the same control. */
function draw(html: string) {
	const { do: command, arg } = (document.activeElement as HTMLElement | null)?.dataset ?? {};
	table.innerHTML = html;
	if (command) table.querySelector<HTMLElement>(`[data-do="${command}"]${arg ? `[data-arg="${arg}"]` : ''}`)?.focus({ preventScroll: true });
	const versionLine = table.querySelector<HTMLElement>('#version');
	if (versionLine) bindVersionDoor(versionLine, version);
	loop?.wake();
}

function drawPrice(price: number, mood: string, ask: string) {
	const words = { '#price-text': String(price), '#mood': mood, '[data-do="ask"]': ask };
	for (const [selector, text] of Object.entries(words)) {
		const element = table.querySelector(selector);
		if (element && element.textContent !== text) element.textContent = text;
	}
}

function say(text: string, isHint = false) {
	line.textContent = text;
	line.classList.toggle('is-hint', isHint);
}

// --- Folding -------------------------------------------------------------------

/** The picture goes dark at once and comes back in the new shape, so the bend and the change are one thing. */
const fold = watchFold((state) => {
	const wasBent = device.dataset.bent === 'true';
	curtain.cut();
	stage.shade(1);
	arrange(state);
	const isBent = isBentNow(state);
	if (isBent === wasBent) game.refresh();
	else game.foldChanged(isBent);
	loop.wake();
});

const isBentNow = ({ seam, isBent }: FoldState) => isBent || seam !== 'none';

function arrange(state: FoldState) {
	device.dataset.seam = state.seam;
	device.dataset.bent = String(isBentNow(state));
	device.toggleAttribute('data-pretend', state.pretend !== 'off');
}

function readFold(): string {
	const state = fold.state();
	const hinge = find('.hinge').getBoundingClientRect();
	const gap = state.seam === 'none' ? '' : `, with a hinge of ${Math.round(Math.min(hinge.width, hinge.height))} px`;
	return `${isBentNow(state) ? 'bent' : 'flat'}, ${SEAM_NAMES[state.seam]}${gap}`;
}

arrange(fold.state());

// --- The game --------------------------------------------------------------------

const game = createGame({
	save, pictures, ruin: places.ruin, shop: places.shop, sound, look, curtain, draw, drawPrice, say,
	showPlace(place) {
		shown = place;
		stage.show(places[place]);
	},
	fold: { reading: readFold, pretend: () => fold.state().pretend, pretendNext: fold.pretendNext },
});
const pad = connectControls(game, panel);
for (const type of ['pointerdown', 'keydown']) addEventListener(type, () => sound.unlock(), { capture: true });

// --- The loop ----------------------------------------------------------------------

let time = 0;
let isResting = false;
let restTimer = 0;

const loop = frameLoop((seconds, now) => {
	time += seconds;
	pad.poll(now);
	stage.shade(curtain.update(seconds));
	const isLooking = look.settle(seconds);
	const place = places[shown];
	place.update(stage.camera, look, time, seconds);
	panel.style.setProperty('--flame', (0.85 * flicker(time)).toFixed(3));
	stage.draw(time);
	stage.watchSpeed(seconds);
	if (curtain.isMoving || isLooking || place.isBusy) return Infinity;
	return isResting && !pad.isConnected ? 0 : AMBIENT_FPS;
});

onIdle((isIdle) => {
	clearTimeout(restTimer);
	isResting = false;
	sound.rest(false);
	if (isIdle) restTimer = window.setTimeout(() => {
		isResting = true;
		sound.rest(true);
	}, REST_AFTER_IDLE_MS);
});

new ResizeObserver(() => {
	stage.fit();
	loop.wake();
}).observe(canvas.parentElement!);
