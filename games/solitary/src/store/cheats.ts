import type { CheatId } from '../core/types.ts';
import { CHEAT_IDS } from '../rules/cheats.ts';
import { load, save } from './storage.ts';

/** Which hidden cheats this player has found. Kept across games. */
const KEY = 'solitary.cheats.v1';
const found: Partial<Record<CheatId, boolean>> = load(KEY, {});

export function hasFound(id: CheatId): boolean {
	return Boolean(found[id]);
}

/** True the first time. */
export function markFound(id: CheatId): boolean {
	if (found[id]) return false;
	found[id] = true;
	save(KEY, found);
	return true;
}

export function unfoundCheats(): CheatId[] {
	return CHEAT_IDS.filter((id) => !found[id]);
}
