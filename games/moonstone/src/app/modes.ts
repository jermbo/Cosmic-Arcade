/** How each mode is named and drawn. */
import type { Mode } from '../core/game.ts';
import type { Charm } from '../core/types.ts';

export const MODE_INFO: Record<Mode, { name: string; blurb: string; charm: Charm }> = {
	classic: { name: 'Classic', blurb: 'Play until there are no moves left', charm: 'star' },
	timed: { name: 'Timed', blurb: '60 seconds. Specials add more', charm: 'rocket' },
	zen: { name: 'Zen', blurb: 'No clock and no losing', charm: 'cloud' },
};

export const formatScore = (score: number) => score.toLocaleString('en');
