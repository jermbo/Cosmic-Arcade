/** The countdown of the timed mode. It counts from timestamps, so a slow or sleeping phone stays right. */
import { every } from '@arcade/app-life';
import { addSeconds } from '../core/game.ts';

const SHOW_EVERY_MS = 200;

export class Clock {
	/** Milliseconds left, as last shown. */
	left = $state(0);
	private endsAt: number | null = null;
	private stopTicking: (() => void) | null = null;
	private readonly onEnd: () => void;

	constructor(left: number, onEnd: () => void) {
		this.left = left;
		this.onEnd = onEnd;
	}

	run() {
		if (this.endsAt !== null || this.left <= 0) return;
		this.endsAt = Date.now() + this.left;
		this.stopTicking = every(SHOW_EVERY_MS, () => this.update());
	}

	/** Stops the count and keeps the time left. */
	hold() {
		if (this.endsAt === null) return;
		this.left = Math.max(0, this.endsAt - Date.now());
		this.endsAt = null;
		this.stopTicking?.();
		this.stopTicking = null;
	}

	add(seconds: number) {
		this.left = addSeconds(this.left, seconds);
	}

	private update() {
		if (this.endsAt === null) return;
		const left = Math.max(0, this.endsAt - Date.now());
		this.left = left;
		if (left > 0) return;
		this.hold();
		this.onEnd();
	}
}
