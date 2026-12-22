<script lang="ts">
	// The sketchbook: one page that the whole crew draws on. `over` lies on top of the page, such as the tape when time is up.
	import { onMount, untrack } from 'svelte';
	import type { Snippet } from 'svelte';
	import type { Stroke, Tool } from '../core/strokes.ts';
	import { MARKER_COLORS, PAGE_H, PAGE_W, PENCIL_COLOR, SIZES, TOOLS, drawStroke, drawStrokes } from '../core/strokes.ts';
	import { SHARP, sizeCanvas } from './drawing.svelte.ts';

	let { strokes, onChange, locked, over }: { strokes: Stroke[]; onChange: (change: (s: Stroke[]) => Stroke[]) => void; locked: boolean; over?: Snippet } = $props();

	let tool = $state<Tool>('pencil');
	let color = $state(MARKER_COLORS[0]);
	let sizes = $state.raw<Record<Tool, number>>({ pencil: 1, marker: 1, eraser: 1 });
	// Undo reaches back to the start of this turn only. Other cooks' lines stay.
	const start = untrack(() => strokes.length);
	let canvas: HTMLCanvasElement;
	let base: HTMLCanvasElement | null = null;
	let live: { pointer: number; stroke: Stroke } | null = null;

	const lines = $derived(strokes);
	const isLocked = $derived(locked);

	const paint = () => {
		const el = canvas;
		if (!el || !base) return;
		const ctx = el.getContext('2d')!;
		ctx.setTransform(1, 0, 0, 1, 0, 0);
		ctx.clearRect(0, 0, el.width, el.height);
		ctx.drawImage(base, 0, 0);
		ctx.setTransform(SHARP, 0, 0, SHARP, 0, 0);
		if (live) drawStroke(ctx, live.stroke);
	};

	onMount(() => void sizeCanvas(canvas));
	// The finished strokes are drawn once, then copied under the stroke in progress.
	$effect(() => {
		const all = lines;
		untrack(() => {
			base ??= document.createElement('canvas');
			drawStrokes(sizeCanvas(base), all);
			paint();
		});
	});

	const commit = () => {
		const done = live;
		if (!done) return;
		live = null;
		// Painted into the base at once, so the line never blinks.
		const ctx = base?.getContext('2d');
		if (ctx) drawStroke(ctx, done.stroke);
		onChange((s) => [...s, done.stroke]);
	};

	// When time is up, the line in progress counts and the page closes.
	$effect(() => {
		if (isLocked) untrack(commit);
	});

	const canUndo = $derived(strokes.length > start);
	const undo = () => onChange((s) => (s.length > start ? s.slice(0, -1) : s));
	$effect(() => {
		const off = isLocked;
		const onKey = (e: KeyboardEvent) => {
			if (off || e.key.toLowerCase() !== 'z' || !(e.ctrlKey || e.metaKey) || e.shiftKey) return;
			e.preventDefault();
			undo();
		};
		window.addEventListener('keydown', onKey);
		return () => window.removeEventListener('keydown', onKey);
	});

	const point = (e: { clientX: number; clientY: number }) => {
		const r = canvas.getBoundingClientRect();
		const to = (n: number) => Math.round(n * 10) / 10;
		return [to(((e.clientX - r.left) / r.width) * PAGE_W), to(((e.clientY - r.top) / r.height) * PAGE_H)];
	};

	const down = (e: PointerEvent & { currentTarget: HTMLCanvasElement }) => {
		// One line at a time: a second finger is ignored.
		if (locked || live || e.button !== 0) return;
		e.currentTarget.setPointerCapture(e.pointerId);
		live = { pointer: e.pointerId, stroke: { tool, color: tool === 'pencil' ? PENCIL_COLOR : color, size: SIZES[tool][sizes[tool]], pts: point(e) } };
		paint();
	};

	const move = (e: PointerEvent) => {
		const cur = live;
		if (!cur || cur.pointer !== e.pointerId) return;
		const [x, y] = point(e);
		const p = cur.stroke.pts;
		if (Math.hypot(x - p[p.length - 2], y - p[p.length - 1]) < 2) return;
		p.push(x, y);
		paint();
	};

	const end = (e: PointerEvent) => {
		if (live?.pointer === e.pointerId) commit();
	};
</script>

<div class="sketch">
	<div class="sheet-area">
		<div class="sheet-page">
			<canvas
				bind:this={canvas}
				class="paper{locked ? ' locked' : ''}"
				aria-label="The sketchbook page. Draw with a finger, a pen or a mouse."
				onpointerdown={down}
				onpointermove={move}
				onpointerup={end}
				onpointercancel={end}
			></canvas>
			{@render over?.()}
		</div>
	</div>
	{#if !locked}
		<div class="tools">
			<div class="row" role="group" aria-label="Tool">
				{#each TOOLS as t (t)}
					<button type="button" class="btn small" aria-pressed={tool === t} onclick={() => (tool = t)}>{t[0].toUpperCase() + t.slice(1)}</button>
				{/each}
				<button type="button" class="btn small" disabled={!canUndo} onclick={undo}>Undo</button>
			</div>
			<div class="row">
				<div class="sizes" role="group" aria-label="Size">
					{#each SIZES[tool] as _, i (i)}
						<button type="button" class="dot" aria-pressed={sizes[tool] === i} aria-label={['Thin', 'Medium', 'Thick'][i]} onclick={() => (sizes = { ...sizes, [tool]: i })}><span style="width: {6 + i * 6}px; height: {6 + i * 6}px"></span></button>
					{/each}
				</div>
				{#if tool === 'marker'}
					<div class="colors" role="group" aria-label="Color">
						{#each MARKER_COLORS as c, i (c)}
							<button type="button" class="swatch" style:background={c} aria-pressed={color === c} aria-label={`Color ${i + 1}`} onclick={() => (color = c)}></button>
						{/each}
					</div>
				{/if}
			</div>
		</div>
	{/if}
</div>
