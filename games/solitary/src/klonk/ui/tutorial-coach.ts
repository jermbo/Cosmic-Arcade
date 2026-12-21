import type { KlonkTable } from '../table.ts';
import { TUTORIAL_STEPS } from '../tutorial.ts';
import type { CoachStepView } from './coach-bubble.ts';

// Which tutorial step the player is on. A step to read waits for "Got it"; a step to do waits until it is done.

export class TutorialCoach {
	/** Read steps the player tapped "Got it" on. */
	private acked = new Set<number>();
	private at = -1;

	reset() {
		this.acked.clear();
		this.at = -1;
	}

	/** The step to show now on this table, or null when the tutorial table is done. */
	stepFor(table: KlonkTable): CoachStepView | null {
		this.at = TUTORIAL_STEPS.findIndex((step, i) => (step.read ? !this.acked.has(i) : !step.done?.(table)));
		const step = TUTORIAL_STEPS[this.at];
		if (!step) return null;
		return { text: step.text, read: Boolean(step.read), spot: step.spot, hint: step.hint?.(table) ?? null };
	}

	/** "Got it" on the step shown. */
	ack() {
		if (this.at >= 0) this.acked.add(this.at);
	}
}
