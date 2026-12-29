// Fingers and the mouse on the plan.
// A finger moves the plan and a tap builds, so nobody builds by accident. Two fingers zoom.
// A mouse draws with a drag when the screen allows it. The wheel zooms, and the middle button moves the plan.
import type { MapCamera, Place } from './map-camera.ts';

/** The keys that are down while the mouse draws. */
export interface Keys {
	isShift: boolean;
	isAlt: boolean;
}

export interface MapHandlers {
	/** True when a drag of the mouse draws. */
	canDraw: () => boolean;
	press: (place: Place, isErasing: boolean, keys: Keys) => void;
	drag: (place: Place, keys: Keys) => void;
	release: () => void;
	tap: (place: Place) => void;
	hover: (place: Place | null) => void;
	/** The camera moved, so the plan must be drawn again. */
	moved: () => void;
}

const TAP_ROOM = 9;
const keysOf = ({ shiftKey, altKey }: PointerEvent): Keys => ({ isShift: shiftKey, isAlt: altKey });

export function listenToMap(canvas: HTMLCanvasElement, camera: MapCamera, handlers: MapHandlers): () => void {
	const fingers = new Map<number, Place>();
	let isDrawing = false;
	let isMoving = false;
	let start: Place = { x: 0, y: 0 };

	const pointOf = (event: PointerEvent | WheelEvent): Place => {
		const box = canvas.getBoundingClientRect();
		return { x: event.clientX - box.left, y: event.clientY - box.top };
	};

	function down(event: PointerEvent) {
		const point = pointOf(event);
		canvas.setPointerCapture(event.pointerId);
		fingers.set(event.pointerId, point);
		if (fingers.size > 1) {
			isMoving = true;
			return;
		}
		start = point;
		isMoving = event.button === 1;
		if (event.button === 1) event.preventDefault();
		if (event.pointerType === 'touch' || event.button === 1 || !handlers.canDraw()) return;
		const place = camera.toPlan(point.x, point.y);
		if (!place) return;
		isDrawing = true;
		handlers.press(place, event.button === 2, keysOf(event));
	}

	function move(event: PointerEvent) {
		const point = pointOf(event);
		const before = fingers.get(event.pointerId);
		if (!before) {
			handlers.hover(camera.toPlan(point.x, point.y));
			return;
		}
		if (isDrawing) {
			const place = camera.toPlan(point.x, point.y);
			if (place) handlers.drag(place, keysOf(event));
			return;
		}
		if (fingers.size === 2) pinch(event.pointerId, before, point);
		else {
			if (!isMoving && Math.hypot(point.x - start.x, point.y - start.y) < TAP_ROOM) return;
			isMoving = true;
			camera.pan(point.x - before.x, point.y - before.y);
		}
		fingers.set(event.pointerId, point);
		handlers.moved();
	}

	function pinch(id: number, before: Place, point: Place) {
		const other = [...fingers].find(([finger]) => finger !== id)![1];
		const spread = (a: Place) => Math.max(1, Math.hypot(a.x - other.x, a.y - other.y));
		camera.pan((point.x - before.x) / 2, (point.y - before.y) / 2);
		camera.zoomAt((point.x + other.x) / 2, (point.y + other.y) / 2, spread(point) / spread(before));
	}

	function up(event: PointerEvent) {
		if (!fingers.delete(event.pointerId)) return;
		if (isDrawing) {
			isDrawing = false;
			handlers.release();
			return;
		}
		const isTap = !isMoving && event.type === 'pointerup';
		if (!fingers.size) isMoving = false;
		const place = isTap ? camera.toPlan(start.x, start.y) : null;
		if (place) handlers.tap(place);
	}

	function wheel(event: WheelEvent) {
		event.preventDefault();
		const point = pointOf(event);
		camera.zoomAt(point.x, point.y, Math.exp(-event.deltaY * (event.ctrlKey ? 0.01 : 0.002)));
		handlers.moved();
	}

	const leave = () => handlers.hover(null);
	const stopMenu = (event: Event) => event.preventDefault();

	canvas.addEventListener('pointerdown', down);
	canvas.addEventListener('pointermove', move);
	canvas.addEventListener('pointerup', up);
	canvas.addEventListener('pointercancel', up);
	canvas.addEventListener('pointerleave', leave);
	canvas.addEventListener('wheel', wheel, { passive: false });
	canvas.addEventListener('contextmenu', stopMenu);
	return () => {
		canvas.removeEventListener('pointerdown', down);
		canvas.removeEventListener('pointermove', move);
		canvas.removeEventListener('pointerup', up);
		canvas.removeEventListener('pointercancel', up);
		canvas.removeEventListener('pointerleave', leave);
		canvas.removeEventListener('wheel', wheel);
		canvas.removeEventListener('contextmenu', stopMenu);
	};
}
