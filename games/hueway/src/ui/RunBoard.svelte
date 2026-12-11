<!-- One board and its tools. Wrapped in a {#key} of the puzzle id, so each board starts clean. -->
<script lang="ts">
	import { untrack } from 'svelte';
	import type { Paths } from '../app/game.ts';
	import { isLinked } from '../app/game.ts';
	import { createLines } from '../app/lines.svelte.ts';
	import type { Settings } from '../app/save.ts';
	import type { Looks } from '../app/shop.ts';
	import type { Puzzle } from '../core/types.ts';
	import Board from './Board.svelte';
	import DevChip from './DevChip.svelte';
	import Icon from './Icon.svelte';

	interface RunBoardProps {
		p: Puzzle;
		looks: Looks;
		settings: Settings;
		initial?: Paths;
		onChange?: (paths: Paths) => void;
		onSolved: () => void;
		onDrawing?: (color: number) => void;
		/** Small marks at the left and right edge where the road comes in and leaves. */
		edges?: { inRow: number; outRow: number };
		/** The answer being drawn in: the board shows these lines and takes no input. */
		show?: { paths: Paths; pulse: number } | null;
		/** A tap while the answer draws. */
		onSkip?: () => void;
	}

	let props: RunBoardProps = $props();

	const p = untrack(() => props.p);
	const lines = createLines(p, () => ({ initial: props.initial, haptics: props.settings.haptics, onChange: props.onChange, onSolved: () => props.onSolved() }));
	$effect(() => {
		const d = lines.drawing;
		const fn = props.onDrawing;
		untrack(() => fn?.(d));
	});
	const at = (row: number) => `${((row + 0.5) / p.h) * 100}%`;
	const show = $derived(props.show);
	const shownLinked = $derived(show ? p.pairs.map((_, k) => isLinked(p, show.paths, k)) : null);
	const looks = $derived(props.looks);
	const settings = $derived(props.settings);
	const edges = $derived(props.edges);
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div class={`board-wrap${edges ? ' with-edges' : ''}${show ? ' showing' : ''}`} onclick={show ? props.onSkip : undefined}>
	<div class="board-frame">
		{#if edges}<span class="edge-in" style={`top: ${at(edges.inRow)}`} aria-hidden="true"></span>{/if}
		{#if show && shownLinked}
			<Board
				puzzle={p}
				paths={show.paths}
				lineLook={looks.line}
				dotLook={looks.dot}
				marks={settings.dotMarks}
				tint={settings.fillTint}
				drawing={-1}
				linked={shownLinked}
				pulse={show.pulse}
				label="The answer to the last board, drawing in"
			/>
		{:else}
			<Board
				puzzle={p}
				paths={lines.view}
				lineLook={looks.line}
				dotLook={looks.dot}
				marks={settings.dotMarks}
				tint={settings.fillTint}
				drawing={lines.drawing}
				linked={lines.linked}
				pulse={lines.pulse}
				solved={lines.solved}
				onDown={lines.down}
				onMove={lines.move}
				onUp={lines.up}
				label={`${p.w} by ${p.h} board, ${lines.progress.linked} of ${lines.progress.total} lines linked, ${lines.progress.fillPct}% filled`}
			/>
		{/if}
		{#if edges}<span class="edge-out" style={`top: ${at(edges.outRow)}`} aria-hidden="true"></span>{/if}
	</div>
	{#if show}
		<button
			type="button"
			class="skip-chip"
			onclick={(e) => {
				e.stopPropagation();
				props.onSkip?.();
			}}
		>
			Skip
		</button>
	{/if}
</div>
<DevChip {p} />
<footer class="tools two">
	<button type="button" class="tool" onclick={lines.undo} disabled={!lines.canUndo || !!show}>
		<Icon name="undo" />
		<span>Undo</span>
	</button>
	<button type="button" class="tool" onclick={lines.clear} disabled={!!show || lines.solved || lines.progress.filled === p.pairs.length * 2}>
		<Icon name="reset" />
		<span>Clear</span>
	</button>
</footer>
