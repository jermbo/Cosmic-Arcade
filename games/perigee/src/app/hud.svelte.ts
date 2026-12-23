/** The numbers of the run that the screen shows. The session writes them, the HUD reads them. */
import type { PowerId } from '../core/types.ts';

export interface Pop {
	id: number;
	text: string;
	kind: 'close' | 'smash' | 'goal';
}

const POP_MS = 1100;
const GOAL_POP_MS = 2600;
const BANNER_MS = 2400;

class Hud {
	score = $state(0);
	meters = $state(0);
	shards = $state(0);
	danger = $state(0);
	times = $state<1 | 2 | 3>(1);
	/** How much of each power-up is left, 0 to 1. */
	powers = $state.raw<{ id: PowerId; share: number }[]>([]);
	lesson = $state('');
	banner = $state('');
	/** The 3, 2, 1 after a pause. 0 is off. */
	count = $state(0);
	pops = $state.raw<Pop[]>([]);
	private nextPop = 1;
	private bannerTimer = 0;

	reset() {
		Object.assign(this, { score: 0, meters: 0, shards: 0, danger: 0, times: 1, powers: [], lesson: '', banner: '', count: 0, pops: [] });
	}

	pop(text: string, kind: Pop['kind']) {
		const id = this.nextPop++;
		this.pops = [...this.pops.slice(-3), { id, text, kind }];
		setTimeout(() => { this.pops = this.pops.filter((pop) => pop.id !== id); }, kind === 'goal' ? GOAL_POP_MS : POP_MS);
	}

	showBanner(text: string) {
		clearTimeout(this.bannerTimer);
		this.banner = text;
		this.bannerTimer = window.setTimeout(() => { this.banner = ''; }, BANNER_MS);
	}
}

export const hud = new Hud();
