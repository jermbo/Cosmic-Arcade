// Kip, the tile buddy. A square letter tile with a face that reacts to play.
import { batterySaver, isIdle, onBatterySaver, onIdle } from '@arcade/app-life';
import { wornHat } from '../book.ts';
import { h } from './dom.ts';
import { hatSvg } from './hats.ts';

export type Mood = 'happy' | 'sad' | 'wow' | 'think' | 'oops';

const FACE = `
<svg viewBox="0 0 64 64" aria-hidden="true">
	<g class="kip__eyes">
		<g class="kip__eye kip__eye--l"><ellipse cx="22" cy="27" rx="6.5" ry="8" fill="#fff" stroke="#141414" stroke-width="3"/><circle class="kip__pupil" cx="23" cy="28" r="3.4" fill="#141414"/></g>
		<g class="kip__eye kip__eye--r"><ellipse cx="42" cy="27" rx="6.5" ry="8" fill="#fff" stroke="#141414" stroke-width="3"/><circle class="kip__pupil" cx="43" cy="28" r="3.4" fill="#141414"/></g>
	</g>
	<g class="kip__joy" fill="none" stroke="#141414" stroke-width="3.4" stroke-linecap="round"><path d="M16 29q6-8 12 0M36 29q6-8 12 0"/></g>
	<path class="kip__mouth kip__mouth--smile" d="M25 42q7 6 14 0" fill="none" stroke="#141414" stroke-width="3.4" stroke-linecap="round"/>
	<path class="kip__mouth kip__mouth--open" d="M25 41q7 10 14 0z" fill="#141414" stroke="#141414" stroke-width="3" stroke-linejoin="round"/>
	<path class="kip__mouth kip__mouth--sad" d="M25 46q7-6 14 0" fill="none" stroke="#141414" stroke-width="3.4" stroke-linecap="round"/>
	<circle class="kip__mouth kip__mouth--o" cx="32" cy="44" r="4" fill="#141414"/>
	<g class="kip__cheeks" fill="#FF8FB1"><ellipse cx="14" cy="38" rx="4" ry="2.6"/><ellipse cx="50" cy="38" rx="4" ry="2.6"/></g>
</svg>`;

/** Kip blinks at a random moment in this window. */
const BLINK_MIN_MS = 2200;
const BLINK_SPREAD_MS = 3200;
/** How long the eyes stay shut. */
const BLINK_SHUT_MS = 140;
/** Pupils move this far (px) at most, and reach it this far (px) from Kip's center. */
const LOOK_MAX_PX = 2.4;
const LOOK_REACH_PX = 200;

export class Kip {
	el: HTMLElement;
	private timer = 0;
	private blinkTimer = 0;
	private hatEl: HTMLElement;
	private stopWatching: (() => void)[] = [];

	/** Puts a hat on (or off, with null). */
	setHat(hat: string | null): void {
		this.hatEl.innerHTML = hat ? hatSvg(hat) : '';
		this.el.classList.toggle('kip--hatted', !!hat);
	}

	constructor(size: 'big' | 'small' = 'small') {
		this.el = h('div', { class: `kip kip--${size}`, 'aria-hidden': 'true', html: FACE });
		this.hatEl = this.el.appendChild(h('span', { class: 'kip__hat' }));
		this.setHat(wornHat()?.hat ?? null);
		// A blink is decoration: it rests while the player is idle and with Battery saver on,
		// so a phone left on the table is not woken every few seconds.
		const syncBlink = () => (isIdle() || batterySaver() ? this.stopBlinking() : this.blinkLoop());
		this.stopWatching.push(onIdle(syncBlink), onBatterySaver(syncBlink));
		syncBlink();
	}

	private blinkLoop() {
		if (this.blinkTimer) return;
		this.blinkTimer = window.setTimeout(() => {
			this.blinkTimer = 0;
			this.el.classList.add('kip--blink');
			setTimeout(() => this.el.classList.remove('kip--blink'), BLINK_SHUT_MS);
			this.blinkLoop();
		}, BLINK_MIN_MS + Math.random() * BLINK_SPREAD_MS);
	}

	private stopBlinking() {
		clearTimeout(this.blinkTimer);
		this.blinkTimer = 0;
	}

	react(mood: Mood, ms = 1100): void {
		clearTimeout(this.timer);
		for (const m of ['happy', 'sad', 'wow', 'think', 'oops']) if (m !== mood) this.el.classList.remove(`kip--${m}`);
		if (this.el.classList.contains(`kip--${mood}`)) {
			// Same mood again: restart it next frame, without a forced layout.
			this.el.classList.remove(`kip--${mood}`);
			requestAnimationFrame(() => this.el.classList.add(`kip--${mood}`));
		} else {
			this.el.classList.add(`kip--${mood}`);
		}
		if (ms > 0) this.timer = window.setTimeout(() => this.el.classList.remove(`kip--${mood}`), ms);
	}

	/** Pupils look toward a point on the screen. */
	look(x: number, y: number): void {
		// At most once a frame: pointer moves can fire far faster than the screen draws.
		this.lookAt = [x, y];
		if (this.lookQueued) return;
		this.lookQueued = true;
		requestAnimationFrame(() => {
			this.lookQueued = false;
			this.applyLook(...this.lookAt);
		});
	}

	private lookAt: [number, number] = [0, 0];
	private lookQueued = false;
	private shownLook = '';

	private applyLook(x: number, y: number): void {
		// Read first, then write: the rect is read before this frame changes anything.
		const r = this.el.getBoundingClientRect();
		const dx = Math.max(-1, Math.min(1, (x - (r.left + r.width / 2)) / LOOK_REACH_PX));
		const dy = Math.max(-1, Math.min(1, (y - (r.top + r.height / 2)) / LOOK_REACH_PX));
		const lx = `${(dx * LOOK_MAX_PX).toFixed(1)}px`;
		const ly = `${(dy * LOOK_MAX_PX).toFixed(1)}px`;
		// A pointer far away keeps the pupils at the edge: no new style each move.
		if (lx + ly === this.shownLook) return;
		this.shownLook = lx + ly;
		this.el.style.setProperty('--lx', lx);
		this.el.style.setProperty('--ly', ly);
	}

	destroy(): void {
		clearTimeout(this.timer);
		this.stopBlinking();
		for (const stop of this.stopWatching) stop();
	}
}
