// What you hear when a page opens or closes.
import { itemById } from '../core/data.ts';
import { cue } from './cues.ts';
import { materialOf } from './item-materials.ts';

export function playPage(kind: string, screen: string, id: string | null) {
	if (kind === 'back') return cue.back();
	if (kind !== 'open') return;
	const item = screen === 'item' && id ? itemById.get(id) : undefined;
	if (screen === 'villager' && id) cue.meet(id);
	else cue.open(item && materialOf(item));
}
