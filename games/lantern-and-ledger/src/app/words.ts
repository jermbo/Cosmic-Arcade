/** What the message line says when something happens in the ruin. */
import { itemOf } from '../core/items.ts';
import { monsterOf } from '../core/monsters.ts';
import type { Ending, RunEvent } from '../core/run.ts';

export function describe(event: RunEvent): string | undefined {
	switch (event.kind) {
		case 'blocked': return 'There is no way through here.';
		case 'foundDoor': return 'Stones slide back. There is a way through.';
		case 'foundNothing': return 'Only cold stone.';
		case 'prayed': return 'You light the candles. Your wounds close.';
		case 'opened': return 'The lid creaks open.';
		case 'found': return `You found: ${itemOf(event.item).name}.`;
		case 'met': return `${monsterOf(event.foe.kind).name} wakes.`;
		case 'struck': return event.isBig ? `A clean opening: ${event.amount} damage!` : `You strike for ${event.amount}.`;
		case 'hurt': return event.amount ? `You take ${event.amount} damage.` : 'It glances off your guard.';
		case 'doused': return `It drinks the light: ${event.amount} oil gone.`;
		case 'mended': return `The roots knit. It heals ${event.amount}.`;
		case 'braced': return 'It waits for you.';
		case 'guarded': return 'You raise your guard.';
		case 'flared': return 'The lantern flares. It staggers back.';
		case 'drank': return 'You drink the tonic. Warmth comes back.';
		case 'won': return 'It falls, and is only dust.';
		case 'retreated': return 'You back out of the room.';
		default: return undefined;
	}
}

export const ENDINGS: Record<Ending, string> = {
	walked: 'You come home on your own feet.',
	dark: 'The lantern went out. You found the stairs by hand, and something fell from your bag.',
	beaten: 'You wake on the shop floor. Half of what you carried is gone.',
};
