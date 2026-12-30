// The keys that move the camera, the same on each screen with a 3D view: W A S D over the ground, E up, Q down, Z to the selection.
import type { CameraRig } from '../../scene/camera-rig.ts';
import { router } from '../../state/router.svelte.ts';

/** To the right, up, and forward. */
const WAYS: Record<string, [number, number, number]> = { w: [0, 0, 1], s: [0, 0, -1], a: [-1, 0, 0], d: [1, 0, 0], e: [0, 1, 0], q: [0, -1, 0] };

export const FLY_KEYS = [
	{ keys: ['W', 'A', 'S', 'D'], text: 'go forward, left, back, right' },
	{ keys: ['E', 'Q'], text: 'go up, go down' },
	{ keys: ['Shift'], text: 'with these keys: faster' },
	{ keys: ['Z'], text: 'go to what is selected, or to the whole base' },
];

export function listenToFlyKeys(rig: CameraRig, focus: () => void): () => void {
	const end = new AbortController();
	const { signal } = end;
	const held = new Set<string>();

	function fly(isFast: boolean) {
		const sum = [0, 1, 2].map((axis) => [...held].reduce((total, key) => total + WAYS[key][axis], 0));
		rig.fly(sum[0], sum[1], sum[2], isFast);
	}

	function stop() {
		if (!held.size) return;
		held.clear();
		fly(false);
	}

	function down(event: KeyboardEvent) {
		// A Mac does not tell that a key goes up while ⌘ is down.
		if (event.ctrlKey || event.metaKey || event.altKey) return stop();
		if (router.sheet || (event.target as HTMLElement).closest('input, select, textarea')) return;
		const key = event.key.toLowerCase();
		if (key === 'z' && !event.repeat) focus();
		if (key === 'shift' && held.size) fly(true);
		if (!WAYS[key] || held.has(key)) return;
		held.add(key);
		fly(event.shiftKey);
	}

	function up(event: KeyboardEvent) {
		const key = event.key.toLowerCase();
		if (held.delete(key) || (key === 'shift' && held.size)) fly(event.shiftKey);
	}

	addEventListener('keydown', down, { signal });
	addEventListener('keyup', up, { signal });
	addEventListener('blur', stop, { signal });
	return () => {
		stop();
		end.abort();
	};
}
