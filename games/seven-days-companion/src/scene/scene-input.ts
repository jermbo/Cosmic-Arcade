// Taps on the 3D view. A drag turns the view (OrbitControls does that), so only a still tap does something.

/** From -1 to 1, from the left to the right and from the bottom to the top. */
export interface ScreenPoint {
	x: number;
	y: number;
}

const TAP_ROOM = 8;

export function listenToTaps(canvas: HTMLCanvasElement, tap: (point: ScreenPoint) => void): () => void {
	let start: { id: number; x: number; y: number } | null = null;

	function down(event: PointerEvent) {
		// A second finger zooms, so the first one does not tap any more.
		start = event.isPrimary && event.button === 0 ? { id: event.pointerId, x: event.clientX, y: event.clientY } : null;
	}

	function move(event: PointerEvent) {
		if (start?.id === event.pointerId && Math.hypot(event.clientX - start.x, event.clientY - start.y) > TAP_ROOM) start = null;
	}

	function up(event: PointerEvent) {
		const isTap = start?.id === event.pointerId;
		start = null;
		if (!isTap) return;
		const box = canvas.getBoundingClientRect();
		tap({ x: ((event.clientX - box.left) / box.width) * 2 - 1, y: 1 - ((event.clientY - box.top) / box.height) * 2 });
	}

	const leave = () => (start = null);

	canvas.addEventListener('pointerdown', down);
	canvas.addEventListener('pointermove', move);
	canvas.addEventListener('pointerup', up);
	canvas.addEventListener('pointercancel', leave);
	return () => {
		canvas.removeEventListener('pointerdown', down);
		canvas.removeEventListener('pointermove', move);
		canvas.removeEventListener('pointerup', up);
		canvas.removeEventListener('pointercancel', leave);
	};
}
