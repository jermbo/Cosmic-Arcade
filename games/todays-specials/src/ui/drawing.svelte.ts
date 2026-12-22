/** A stored drawing, and the canvas size that every drawing shares. */
import { getDrawing, putDrawing } from '../app/drawings.ts';
import type { Stroke } from '../core/strokes.ts';
import { PAGE_H, PAGE_W } from '../core/strokes.ts';

/** The canvas holds more pixels than the page, so lines stay crisp. */
export const SHARP = 1.5;

export const sizeCanvas = (canvas: HTMLCanvasElement) => {
	canvas.width = PAGE_W * SHARP;
	canvas.height = PAGE_H * SHARP;
	const ctx = canvas.getContext('2d')!;
	ctx.setTransform(SHARP, 0, 0, SHARP, 0, 0);
	return ctx;
};

/**
 * A stored drawing, and a way to change it. `strokes` is null while it loads.
 * Call it when the component starts.
 */
export function useDrawing(id: () => string) {
	const want = $derived(id());
	let loaded = $state.raw<{ id: string; strokes: Stroke[] } | null>(null);
	$effect(() => {
		const at = want;
		let gone = false;
		void getDrawing(at).then((strokes) => {
			if (!gone) loaded = { id: at, strokes };
		});
		return () => {
			gone = true;
		};
	});
	return {
		get strokes() {
			return loaded?.id === want ? loaded.strokes : null;
		},
		save(change: (strokes: Stroke[]) => Stroke[]) {
			const cur = loaded;
			const at = want;
			if (!cur || cur.id !== at) return;
			const strokes = change(cur.strokes);
			void putDrawing(at, strokes);
			loaded = { id: at, strokes };
		},
	};
}
