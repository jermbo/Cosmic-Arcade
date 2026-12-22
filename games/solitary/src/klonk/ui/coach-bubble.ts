import type { Hint } from '../../core/types.ts';
import type { Board } from '../../ui/board.ts';
import type { CoachSpot } from '../tutorial.ts';
import { bump, type KlonkHud } from './klonk-hud.ts';

// The tutorial's speech bubble over the table, the HUD part it points at, and the card or stock it lights up.

export const COACH_HTML = `
	<div class="coach" role="status" aria-live="polite" hidden>
		<p class="coach__text"></p>
		<div class="coach__actions">
			<button class="btn btn--small btn--ghost" data-coach="skip">Skip tutorial</button>
			<button class="btn btn--small btn--primary" data-coach="next">Got it</button>
		</div>
	</div>`;

const SPOTS: Exclude<CoachSpot, null>[] = ['score', 'streak', 'passes', 'cash'];

export interface CoachStepView {
	text: string;
	/** A step to read: it shows "Got it". */
	read: boolean;
	spot: CoachSpot;
	hint: Hint | null;
}

export class CoachBubble {
	private el: HTMLElement;
	private text: HTMLElement;
	private next: HTMLElement;
	private hud: KlonkHud;
	private board: Board;
	private say: (text: string) => void;
	private shownHint: Hint | null = null;

	/** `root` holds COACH_HTML. `say` reads text out to a screen reader. */
	constructor(root: HTMLElement, hud: KlonkHud, board: Board, say: (text: string) => void) {
		this.el = root.querySelector<HTMLElement>('.coach')!;
		this.text = this.el.querySelector<HTMLElement>('.coach__text')!;
		this.next = this.el.querySelector<HTMLElement>('[data-coach="next"]')!;
		this.hud = hud;
		this.board = board;
		this.say = say;
	}

	/** Show a step, or hide the coach with null. */
	show(step: CoachStepView | null) {
		this.el.hidden = !step;
		if (step) this.showText(step);
		for (const spot of SPOTS) this.hud.spotOf(spot).classList.toggle('is-spot', step?.spot === spot);
		this.lightUp(step?.hint ?? null);
	}

	private showText(step: CoachStepView) {
		if (this.text.textContent !== step.text) {
			this.text.textContent = step.text;
			bump(this.el);
			this.say(step.text);
		}
		this.next.hidden = !step.read;
		this.el.style.bottom = `${this.hud.bar.offsetHeight + 10}px`;
	}

	/** Light up the card or stock of the step, when it changed. */
	private lightUp(hint: Hint | null) {
		const same = JSON.stringify(hint) === JSON.stringify(this.shownHint);
		this.shownHint = hint;
		if (same && this.board.hint === hint) return;
		this.board.hint = hint;
		this.board.updateHighlights();
	}
}
