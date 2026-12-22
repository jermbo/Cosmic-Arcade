/** How each mode is named and drawn. */
import type { Mode } from '../core/game.ts';
import type { Stone } from '../core/types.ts';

export const MODE_INFO: Record<Mode, { name: string; blurb: string; stone: Stone }> = {
	classic: { name: 'Classic', blurb: 'Play until there are no moves left', stone: 'amber' },
	timed: { name: 'Timed', blurb: '60 seconds. Specials add more', stone: 'copper' },
	zen: { name: 'Zen', blurb: 'No clock and no losing', stone: 'sapphire' },
};

export const formatScore = (score: number) => score.toLocaleString('en');
