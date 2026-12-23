/**
 * Swipes on an element, for touch and mouse. The move starts as soon as the finger has
 * gone far enough, not when it lifts. One swipe is one move.
 */
import type { Attachment } from 'svelte/attachments';
import type { Dir } from '../core/types.ts';

const FAR_ENOUGH = 22;

export function swipe(onSwipe: (dir: Dir) => void): Attachment<HTMLElement> {
	return (node) => {
		let start: { id: number; x: number; y: number } | null = null;
		/** The finger swiped, so the click that follows is not a tap. */
		let swiped = false;

		const down = (e: PointerEvent) => {
			if (!e.isPrimary || e.button !== 0) return;
			start = { id: e.pointerId, x: e.clientX, y: e.clientY };
			swiped = false;
		};
		const moveTo = (e: PointerEvent) => {
			if (!start || e.pointerId !== start.id) return;
			const dx = e.clientX - start.x;
			const dy = e.clientY - start.y;
			if (Math.max(Math.abs(dx), Math.abs(dy)) < FAR_ENOUGH) return;
			start = null;
			swiped = true;
			if (Math.abs(dx) > Math.abs(dy)) onSwipe(dx > 0 ? 'right' : 'left');
			else onSwipe(dy > 0 ? 'down' : 'up');
		};
		const end = () => (start = null);
		const click = (e: MouseEvent) => {
			if (!swiped || e.detail === 0) return;
			swiped = false;
			e.preventDefault();
			e.stopPropagation();
		};

		node.addEventListener('pointerdown', down);
		window.addEventListener('pointermove', moveTo, { passive: true });
		window.addEventListener('pointerup', end);
		window.addEventListener('pointercancel', end);
		node.addEventListener('click', click, true);
		return () => {
			node.removeEventListener('pointerdown', down);
			window.removeEventListener('pointermove', moveTo);
			window.removeEventListener('pointerup', end);
			window.removeEventListener('pointercancel', end);
			node.removeEventListener('click', click, true);
		};
	};
}
