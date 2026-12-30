// The keys of the Build screen. G goes into the base on foot: from there, see `walk-keys.ts`. W A S D, Q, E and Z are for the camera: see `fly-keys.ts`.
import { actions } from '../../state/build/actions.svelte.ts';
import { hand } from '../../state/build/hand.svelte.ts';
import type { Tool } from '../../state/build/hand.svelte.ts';
import { lines } from '../../state/build/lines.svelte.ts';
import { hands } from '../../state/build/live.svelte.ts';
import { plan } from '../../state/build/plan.svelte.ts';
import { stepIn } from '../../state/build/pointer.svelte.ts';
import { walking } from '../../state/build/walk.svelte.ts';
import { workspace } from '../../state/workspace.svelte.ts';
import { zombies } from '../../state/zombies.svelte.ts';
import type { IconName } from '../parts/icons.ts';

export const TOOLS: { tool: Tool; name: string; icon: IconName; key: string; onPhone: boolean }[] = [
	{ tool: 'select', name: 'Select', icon: 'select', key: 'V', onPhone: true },
	{ tool: 'build', name: 'Build', icon: 'build', key: 'B', onPhone: true },
	{ tool: 'erase', name: 'Erase', icon: 'erase', key: 'X', onPhone: true },
	{ tool: 'look', name: 'Free move', icon: 'hand', key: 'H', onPhone: false },
];

const MOVES: Record<string, [number, number, number]> = { arrowleft: [-1, 0, 0], arrowright: [1, 0, 0], arrowup: [0, -1, 0], arrowdown: [0, 1, 0], pageup: [0, 0, 1], pagedown: [0, 0, -1] };

/** On the plan, the arrows move a cursor when there is no part to move. */
const usesCursor = (): boolean => workspace.view !== 'model' && (!hands.live || lines.isAdding);

function move([dx, dy, dz]: [number, number, number]) {
	if (usesCursor() && !dz) plan.moveCursor(dx, dy);
	else if (!lines.isAdding) actions.nudge(dx, dy, dz);
}

function finish() {
	if (usesCursor() && plan.cursor) plan.useCursor();
	else actions.done();
}

function stop() {
	if (walking.isPlacing) return walking.cancel();
	zombies.tool = 'look';
	plan.dropCursor();
	actions.done();
}

function remove() {
	if (hands.live) actions.remove();
	else plan.eraseCursor();
}

const COMMANDS: Record<string, () => void> = { y: hands.redo, a: actions.selectAll, d: actions.copy };
const KEYS: Record<string, () => void> = {
	r: actions.turn,
	t: actions.tip,
	f: () => (hand.slope = hand.slope === 0 ? 1 : 0),
	g: stepIn,
	enter: finish,
	escape: stop,
	delete: remove,
	backspace: remove,
	'[': () => actions.stepLevel(-1),
	']': () => actions.stepLevel(1),
	...Object.fromEntries(TOOLS.map(({ tool, key }) => [key.toLowerCase(), () => actions.useTool(tool)])),
};

/** What a key does. Null when it does nothing here. */
export function actionOf(event: KeyboardEvent): (() => void) | null {
	const key = event.key.toLowerCase();
	if (event.ctrlKey || event.metaKey) {
		if (key === 'z') return event.shiftKey ? hands.redo : hands.undo;
		return COMMANDS[key] ?? null;
	}
	if (event.altKey) return null;
	if (MOVES[key]) return () => move(MOVES[key]);
	const held = hand.belt[Number(key) - 1];
	return held ? () => actions.take(held) : (KEYS[key] ?? null);
}
