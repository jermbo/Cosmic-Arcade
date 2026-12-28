// Fingers and the mouse on the 3D view. A drag turns the view (OrbitControls does that), so only a still tap does something.

export interface SceneHandlers {
	/** What the finger or the mouse points at. Null when it points at nothing, or when the view turns. */
	aim: (point: ScreenPoint | null) => void;
	tap: (point: ScreenPoint) => void;
	/** The right button of the mouse. */
	erase: (point: ScreenPoint) => void;
}

/** From -1 to 1, from the left to the right and from the bottom to the top. */
export interface ScreenPoint {
	x: number;
	y: number;
}

const TAP_ROOM = 8;
const RIGHT_BUTTON = 2;

export function listenToScene(canvas: HTMLCanvasElement, handlers: SceneHandlers): () => void {
	let start: { id: number; x: number; y: number; button: number } | null = null;
	let frame = 0;

	const pointOf = (event: PointerEvent): ScreenPoint => {
		const box = canvas.getBoundingClientRect();
		return { x: ((event.clientX - box.left) / box.width) * 2 - 1, y: 1 - ((event.clientY - box.top) / box.height) * 2 };
	};

	function aim(point: ScreenPoint | null) {
		cancelAnimationFrame(frame);
		frame = requestAnimationFrame(() => handlers.aim(point));
	}

	function down(event: PointerEvent) {
		// A second finger zooms, so the first one does not tap any more.
		start = event.isPrimary ? { id: event.pointerId, x: event.clientX, y: event.clientY, button: event.button } : null;
		aim(start ? pointOf(event) : null);
	}

	function move(event: PointerEvent) {
		if (!start) {
			if (event.pointerType !== 'touch' && !event.buttons) aim(pointOf(event));
			return;
		}
		if (event.pointerId !== start.id || Math.hypot(event.clientX - start.x, event.clientY - start.y) <= TAP_ROOM) return;
		start = null;
		aim(null);
	}

	function up(event: PointerEvent) {
		const tapped = start;
		start = null;
		if (event.pointerType === 'touch') aim(null);
		if (!tapped || tapped.id !== event.pointerId) return;
		if (tapped.button === RIGHT_BUTTON) handlers.erase(pointOf(event));
		else if (tapped.button === 0) handlers.tap(pointOf(event));
	}

	function leave() {
		start = null;
		aim(null);
	}

	canvas.addEventListener('pointerdown', down);
	canvas.addEventListener('pointermove', move);
	canvas.addEventListener('pointerup', up);
	canvas.addEventListener('pointercancel', leave);
	canvas.addEventListener('pointerleave', leave);
	return () => {
		cancelAnimationFrame(frame);
		canvas.removeEventListener('pointerdown', down);
		canvas.removeEventListener('pointermove', move);
		canvas.removeEventListener('pointerup', up);
		canvas.removeEventListener('pointercancel', leave);
		canvas.removeEventListener('pointerleave', leave);
	};
}
