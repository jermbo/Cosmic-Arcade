// Where the pointer is on the 3D view, and taps on it. A drag is for the camera, so only a still tap does something.

/** From -1 to 1, from the left to the right and from the bottom to the top. */
export interface ScreenPoint {
	x: number;
	y: number;
}

/** How far the pointer moves before it is a drag, in pixels. */
export const ROOM = { mouse: 4, finger: 9 };

export function pointOn(canvas: HTMLElement, { clientX, clientY }: { clientX: number; clientY: number }): ScreenPoint {
	const box = canvas.getBoundingClientRect();
	return { x: ((clientX - box.left) / box.width) * 2 - 1, y: 1 - ((clientY - box.top) / box.height) * 2 };
}

/** On a Mac, Control with a click is a right click. */
export const isRightButton = ({ button, ctrlKey }: PointerEvent): boolean => button === 2 || (button === 0 && ctrlKey);

export function listenToTaps(canvas: HTMLCanvasElement, tap: (point: ScreenPoint) => void): () => void {
	const end = new AbortController();
	const { signal } = end;
	let start: { id: number; x: number; y: number } | null = null;

	function down(event: PointerEvent) {
		// A second finger zooms, so the first one does not tap any more.
		start = event.isPrimary && event.button === 0 && !event.ctrlKey ? { id: event.pointerId, x: event.clientX, y: event.clientY } : null;
	}

	function move(event: PointerEvent) {
		const room = event.pointerType === 'touch' ? ROOM.finger : ROOM.mouse;
		if (start?.id === event.pointerId && Math.hypot(event.clientX - start.x, event.clientY - start.y) > room) start = null;
	}

	function up(event: PointerEvent) {
		const isTap = start?.id === event.pointerId;
		start = null;
		if (isTap) tap(pointOn(canvas, event));
	}

	canvas.addEventListener('pointerdown', down, { signal });
	canvas.addEventListener('pointermove', move, { signal });
	canvas.addEventListener('pointerup', up, { signal });
	canvas.addEventListener('pointercancel', () => (start = null), { signal });
	return () => end.abort();
}
