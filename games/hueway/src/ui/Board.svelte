<!--
	The board: an SVG of soft squares, lines and dots. One cell is 10 units.
	Line and dot styles are shop items: each has a snippet below.
-->
<script lang="ts" module>
	import type { Puzzle } from '../core/types.ts';

	/** A small solved board for the tips. */
	export const DEMO: Puzzle = {
		id: 'demo',
		seed: 0,
		level: 'easy',
		w: 3,
		h: 3,
		pairs: [
			{ a: 0, b: 8 },
			{ a: 3, b: 6 },
		],
		solution: [
			[0, 1, 2, 5, 8],
			[3, 4, 7, 6],
		],
	};
</script>

<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { Paths } from '../app/game.ts';
	import { MARKS } from './bits.ts';

	interface BoardProps {
		puzzle: Puzzle;
		paths: Paths;
		lineLook: string;
		dotLook: string;
		marks: boolean;
		tint: boolean;
		/** The color being drawn, for the glow under the finger. */
		drawing: number;
		/** Colors whose line is linked. */
		linked: boolean[];
		/** The keyboard cursor, or -1. */
		cursor?: number;
		/** A color that just linked: its dots pulse once. */
		pulse?: number;
		solved?: boolean;
		onDown?: (cell: number) => void;
		onMove?: (cell: number) => void;
		onUp?: () => void;
		className?: string;
		label?: string;
		/** Squares to ring (the lab marks where two answers differ). */
		flags?: number[];
		/** Dots waiting for their partner (the lab's maker): ringed. */
		lones?: number[];
	}

	let { puzzle: p, paths, lineLook, dotLook, marks, tint, drawing, linked, cursor = -1, pulse = -1, solved, onDown, onMove, onUp, className, label, flags = [], lones = [] }: BoardProps = $props();

	const S = 10;
	const PAD = 1.6;
	/** The soft clay shadow under the board. */
	const DROP = 1.2;
	const cx = (w: number, cell: number) => (cell % w) * S + S / 2;
	const cy = (w: number, cell: number) => Math.floor(cell / w) * S + S / 2;

	const col = (k: number) => `var(--c${k})`;

	function pathD(w: number, path: number[]) {
		return path.map((c, i) => `${i ? 'L' : 'M'} ${cx(w, c)} ${cy(w, c)}`).join(' ');
	}

	const petals = Array.from({ length: 5 }, (_, i) => (i / 5) * Math.PI * 2 - Math.PI / 2);

	const w = $derived(p.w);
	const h = $derived(p.h);
	let svg: SVGSVGElement;
	let active = false;

	const cellAt = (e: PointerEvent) => {
		const r = svg.getBoundingClientRect();
		const unit = r.width / (w * S + PAD * 2);
		const x = (e.clientX - r.left) / unit - PAD;
		const y = (e.clientY - r.top) / unit - PAD;
		const c = Math.max(0, Math.min(w - 1, Math.floor(x / S)));
		const rr = Math.max(0, Math.min(h - 1, Math.floor(y / S)));
		return rr * w + c;
	};

	const owner = $derived.by(() => {
		const out = new Int8Array(w * h).fill(-1);
		paths.forEach((path, k) => path.forEach((c) => (out[c] = k)));
		return out;
	});
	const head = $derived(drawing >= 0 ? paths[drawing][paths[drawing].length - 1] : -1);

	type LineLook = Snippet<[string, number, [number, number][]]>;
	type DotLook = Snippet<[number, number, number]>;

	/** Every line style. Add a shop line by adding a snippet and a case here. */
	const LINE_LOOKS: Record<string, LineLook> = { ribbon, yarn, brush, glass };
	/** Every dot style. Add a shop dot by adding a snippet and a case here. */
	const DOT_LOOKS: Record<string, DotLook> = { pebble, button, gem, bloom };

	const look = $derived(LINE_LOOKS[lineLook] ?? LINE_LOOKS.ribbon);
	const dot = $derived(DOT_LOOKS[dotLook] ?? DOT_LOOKS.pebble);

	function gemPoints(x: number, y: number) {
		const r = 3.8;
		return Array.from({ length: 6 }, (_, i) => {
			const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
			return [x + Math.cos(a) * r, y + Math.sin(a) * r];
		});
	}
	const pts = (list: number[][]) => list.map((q) => q.join(',')).join(' ');

	function pointerDown(e: PointerEvent) {
		if (e.button > 0) return;
		e.preventDefault();
		try {
			svg?.setPointerCapture(e.pointerId);
		} catch {
			// Some pointers can't be captured. Moves still arrive while over the board.
		}
		active = true;
		onDown!(cellAt(e));
	}
	function pointerMove(e: PointerEvent) {
		if (active) onMove!(cellAt(e));
	}
	function pointerEnd() {
		if (!active) return;
		active = false;
		onUp!();
	}
</script>

{#snippet ribbon(d: string, k: number)}
	<path {d} class="ln-shadow" />
	<path {d} stroke={col(k)} stroke-width={3.8} />
	<path {d} class="ln-sheen" stroke-width={1.1} transform="translate(-0.55 -0.65)" />
{/snippet}

{#snippet yarn(d: string, k: number)}
	<path {d} class="ln-shadow" />
	<path {d} stroke={col(k)} stroke-width={3.6} />
	<path {d} class="ln-twist" stroke-width={3.6} stroke-dasharray="0.7 1.1" />
	<path {d} class="ln-sheen" stroke-width={0.8} stroke-dasharray="0.7 1.1" transform="translate(-0.4 -0.5)" />
{/snippet}

{#snippet brush(d: string, k: number, ends: [number, number][])}
	<path {d} stroke={col(k)} stroke-width={5} opacity={0.32} />
	<path {d} stroke={col(k)} stroke-width={3} />
	{#each ends as [x, y], i (i)}
		<circle cx={x} cy={y} r={2.9} fill={col(k)} opacity={0.45} />
	{/each}
{/snippet}

{#snippet glass(d: string, k: number)}
	<path {d} class="ln-shadow" />
	<path {d} stroke={col(k)} stroke-width={4.2} opacity={0.38} />
	<path {d} stroke={col(k)} stroke-width={1.9} />
	<path {d} class="ln-glint" stroke-width={0.7} transform="translate(-0.9 -0.9)" />
{/snippet}

{#snippet pebble(x: number, y: number, k: number)}
	<ellipse cx={x} cy={y + 0.9} rx={3.5} ry={3.2} class="dt-shadow" />
	<circle cx={x} cy={y} r={3.5} fill={col(k)} class="dt-body" />
	<ellipse cx={x - 1.1} cy={y - 1.3} rx={1.4} ry={0.9} class="dt-shine" />
{/snippet}

{#snippet button(x: number, y: number, k: number)}
	<ellipse cx={x} cy={y + 0.9} rx={3.6} ry={3.3} class="dt-shadow" />
	<circle cx={x} cy={y} r={3.6} fill={col(k)} class="dt-body" />
	<circle cx={x} cy={y} r={2.6} class="dt-rim" />
	{#each [[-0.8, -0.8], [0.8, -0.8], [-0.8, 0.8], [0.8, 0.8]] as [dx, dy], i (i)}
		<circle cx={x + dx} cy={y + dy} r={0.42} class="dt-hole" />
	{/each}
{/snippet}

{#snippet gem(x: number, y: number, k: number)}
	{@const g = gemPoints(x, y)}
	<ellipse cx={x} cy={y + 1} rx={3.4} ry={3} class="dt-shadow" />
	<polygon points={pts(g)} fill={col(k)} stroke-linejoin="round" stroke={col(k)} stroke-width={0.6} class="dt-body" />
	<polygon points={pts([g[5], g[0], g[1], [x, y]])} class="dt-facet" />
	<polygon points={pts([g[2], g[3], g[4], [x, y]])} class="dt-dark" />
{/snippet}

{#snippet bloom(x: number, y: number, k: number)}
	<ellipse cx={x} cy={y + 1} rx={3.6} ry={3.2} class="dt-shadow" />
	{#each petals as a, i (i)}
		<circle cx={x + Math.cos(a) * 2} cy={y + Math.sin(a) * 2} r={1.9} fill={col(k)} class="dt-body" />
	{/each}
	<circle cx={x} cy={y} r={1.5} class="dt-heart" />
{/snippet}

<svg
	bind:this={svg}
	class={`board${solved ? ' solved' : ''} ${className ?? ''}`}
	viewBox={`${-PAD} ${-PAD} ${w * S + PAD * 2} ${h * S + PAD * 2 + DROP}`}
	role={onDown ? 'application' : 'img'}
	aria-label={label ?? 'Puzzle board'}
	onpointerdown={onDown && pointerDown}
	onpointermove={onMove && pointerMove}
	onpointerup={onUp && pointerEnd}
	onpointercancel={onUp && pointerEnd}
>
	<rect x={-PAD} y={-PAD + DROP} width={w * S + PAD * 2} height={h * S + PAD * 2} rx={4.5} class="bd-drop" />
	<rect x={-PAD} y={-PAD} width={w * S + PAD * 2} height={h * S + PAD * 2} rx={4.5} class="bd-back" />
	<g class="bd-cells">
		{#each { length: w * h } as _, i (i)}
			<rect
				x={(i % w) * S + 0.55}
				y={Math.floor(i / w) * S + 0.55}
				width={S - 1.1}
				height={S - 1.1}
				rx={2.4}
				class="bd-cell"
				style={tint && owner[i] >= 0 ? `fill: color-mix(in oklab, ${col(owner[i])} var(--tint-mix), var(--well))` : undefined}
			/>
		{/each}
	</g>
	{#if head >= 0}
		<circle cx={cx(w, head)} cy={cy(w, head)} r={7.5} fill={col(drawing)} class="bd-halo" />
	{/if}
	<g class="bd-lines" fill="none" stroke-linecap="round" stroke-linejoin="round">
		{#each paths as path, k (k)}
			{#if path.length > 1}
				<g class={linked[k] ? 'ln linked' : 'ln'}>
					{@render look(pathD(w, path), k, [
						[cx(w, path[0]), cy(w, path[0])],
						[cx(w, path[path.length - 1]), cy(w, path[path.length - 1])],
					])}
				</g>
			{/if}
		{/each}
	</g>
	<g class="bd-dots">
		{#each p.pairs as pair, k}
			{#each [pair.a, pair.b] as c, i (`${k}-${i}`)}
				<g class={`dt${linked[k] ? ' linked' : ''}${pulse === k ? ' pulse' : ''}`} style={`--ox: ${cx(w, c)}px; --oy: ${cy(w, c)}px`}>
					{@render dot(cx(w, c), cy(w, c), k)}
					{#if marks}
						<path d={MARKS[k]} class="dt-mark" transform={`translate(${cx(w, c) - 1.8} ${cy(w, c) - 1.8}) scale(0.3)`} />
					{/if}
				</g>
			{/each}
		{/each}
	</g>
	{#each lones as c (c)}
		<circle cx={cx(w, c)} cy={cy(w, c)} r={4.6} class="bd-lone" />
	{/each}
	{#each flags as c (c)}
		<rect x={(c % w) * S + 0.6} y={Math.floor(c / w) * S + 0.6} width={S - 1.2} height={S - 1.2} rx={2.4} class="bd-flag" />
	{/each}
	{#if cursor >= 0}
		<rect x={(cursor % w) * S + 0.3} y={Math.floor(cursor / w) * S + 0.3} width={S - 0.6} height={S - 0.6} rx={2.6} class="bd-cursor" />
	{/if}
</svg>
