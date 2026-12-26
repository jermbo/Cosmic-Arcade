// A small knock in the hand, on phones that can do it. No sound also means no knock.
import { isSoundOn } from '../sound/player.ts';

const PATTERNS = { check: [9], done: [9, 380, 16, 60, 26] };

export function knock(kind: keyof typeof PATTERNS) {
	if (isSoundOn()) navigator.vibrate?.(PATTERNS[kind]);
}
