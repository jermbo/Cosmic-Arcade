/** Keys and swipes that move the runner. */
import type { Action } from '../core/types.ts';

const SWIPE_DISTANCE = 22;
const KEYS: Record<string, Action> = {
	ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
	ArrowUp: 'jump', KeyW: 'jump', Space: 'jump', ArrowDown: 'slide', KeyS: 'slide',
};

export function listenToKeys(onAction: (action: Action) => boolean): () => void {
	const press = (event: KeyboardEvent) => {
		const action = KEYS[event.code];
		if (!action || event.metaKey || event.ctrlKey || event.altKey) return;
		if (event.repeat || onAction(action)) event.preventDefault();
	};
	window.addEventListener('keydown', press);
	return () => window.removeEventListener('keydown', press);
}

/** A swipe counts as soon as it is long enough, before the finger lifts. One swipe is one move. */
export function listenToSwipes(area: HTMLElement, onAction: (action: Action) => boolean) {
	let from: { x: number; y: number; id: number } | null = null;
	area.addEventListener('pointerdown', (event) => { from = { x: event.clientX, y: event.clientY, id: event.pointerId }; });
	area.addEventListener('pointermove', (event) => {
		if (!from || from.id !== event.pointerId) return;
		const across = event.clientX - from.x;
		const down = event.clientY - from.y;
		if (Math.hypot(across, down) < SWIPE_DISTANCE) return;
		onAction(swipeAction(across, down));
		from = null;
	});
	for (const type of ['pointerup', 'pointercancel'] as const) area.addEventListener(type, () => { from = null; });
	area.addEventListener('contextmenu', (event) => event.preventDefault());
}

function swipeAction(across: number, down: number): Action {
	if (Math.abs(across) > Math.abs(down)) return across > 0 ? 'right' : 'left';
	return down > 0 ? 'slide' : 'jump';
}
