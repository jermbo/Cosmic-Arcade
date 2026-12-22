<!-- The board: draws the stage's pieces, and turns swipes, taps and keys into swaps. -->
<script lang="ts">
	import { onMount } from 'svelte';
	import { areNeighbors, cellAt, columnOf, inside, rowOf } from '../core/grid.ts';
	import { SIZE } from '../core/tuning.ts';
	import { motionNumbers } from '../feel/feel.svelte.ts';
	import { temple } from '../feel/temple.svelte.ts';
	import { MARGIN, Sparks } from '../fx/sparks.ts';
	import PieceArt from './PieceArt.svelte';
	import type { Stage } from './stage.svelte.ts';

	interface BoardProps {
		stage: Stage;
		/** The two cells of a hint, or none. */
		hint: number[];
		/** The colors changed when this changes. */
		looks: string;
		calm: boolean;
		locked: boolean;
		onSwap: (from: number, to: number) => void;
		onTouch: () => void;
	}

	let { stage, hint, looks, calm, locked, onSwap, onTouch }: BoardProps = $props();

	/** How far a finger must go, in cells, before it is a swipe. */
	const SWIPE_AT = 0.42;
	const ARROWS: Record<string, [row: number, column: number]> = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };

	const motion = $derived(motionNumbers());

	/** Only a full moon on this board sends light over it, not one from before. */
	const floodsBefore = temple.floods;

	let board: HTMLElement;
	let canvas: HTMLCanvasElement;
	let selected = $state<number | null>(null);
	/** Where the arrow keys are. Shown only after a key is used. */
	let cursor = $state<number | null>(null);
	let press = $state.raw<{ cell: number; x: number; y: number; cellSize: number; wasSelected: boolean } | null>(null);
	let pull = $state.raw({ x: 0, y: 0 });

	onMount(() => {
		const sparks = new Sparks(canvas);
		stage.sparks = sparks;
		stage.boardElement = board;
		return () => {
			sparks.destroy();
			stage.sparks = null;
		};
	});
	$effect(() => {
		void looks;
		stage.sparks?.readColors();
	});
	$effect(() => {
		if (stage.sparks) stage.sparks.calm = calm;
	});

	function swap(from: number, to: number) {
		selected = null;
		press = null;
		pull = { x: 0, y: 0 };
		if (!stage.busy && !locked) onSwap(from, to);
	}

	function startPress(event: PointerEvent) {
		if (locked || !event.isPrimary || event.button !== 0) return;
		onTouch();
		cursor = null;
		const area = board.getBoundingClientRect();
		const cellSize = area.width / SIZE;
		const row = Math.floor((event.clientY - area.top) / cellSize);
		const column = Math.floor((event.clientX - area.left) / cellSize);
		if (!inside(row, column)) return;
		const cell = cellAt(row, column);
		if (selected !== null && areNeighbors(selected, cell)) return swap(selected, cell);
		board.setPointerCapture(event.pointerId);
		press = { cell, x: event.clientX, y: event.clientY, cellSize, wasSelected: selected === cell };
		selected = cell;
	}

	function movePress(event: PointerEvent) {
		if (!press) return;
		const x = (event.clientX - press.x) / press.cellSize;
		const y = (event.clientY - press.y) / press.cellSize;
		const across = Math.abs(x) > Math.abs(y);
		const row = rowOf(press.cell) + (across ? 0 : Math.sign(y));
		const column = columnOf(press.cell) + (across ? Math.sign(x) : 0);
		const canGo = inside(row, column);
		const isSwipe = Math.max(Math.abs(x), Math.abs(y)) >= SWIPE_AT;
		if (isSwipe && canGo && !stage.busy) return swap(press.cell, cellAt(row, column));
		// The piece leans after the finger, up to the point where it goes.
		const lean = (amount: number) => (canGo ? Math.max(-SWIPE_AT, Math.min(SWIPE_AT, amount)) : amount * 0.12);
		pull = across ? { x: lean(x), y: 0 } : { x: 0, y: lean(y) };
	}

	function endPress() {
		if (!press) return;
		if (press.wasSelected) selected = null;
		press = null;
		pull = { x: 0, y: 0 };
	}

	function pressKey(event: KeyboardEvent) {
		const arrow = ARROWS[event.key];
		const isPick = event.key === 'Enter' || event.key === ' ';
		if (!arrow && !isPick) return;
		event.preventDefault();
		onTouch();
		if (cursor === null) return void (cursor = selected ?? cellAt(3, 3));
		if (isPick) return void (selected = selected === cursor ? null : cursor);
		const row = rowOf(cursor) + arrow[0];
		const column = columnOf(cursor) + arrow[1];
		if (!inside(row, column)) return;
		const next = cellAt(row, column);
		if (selected === cursor) swap(cursor, next);
		cursor = next;
	}

	const cellOf = (row: number, column: number) => (inside(row, column) ? cellAt(row, column) : -1);
</script>

<div class="board-frame" style:--margin={MARGIN}>
	<div class="board" class:locked>
		<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
		<div
			class="board-in leave-{motion.clear}"
			style:--fall-curve={motion.fallCurve}
			style:--clear-ms="{motion.clearMs}ms"
			style:--lift={motion.swapLift}
			bind:this={board}
			role="application"
			tabindex="0"
			aria-label="The board. Arrows move, Enter picks a stone up, and an arrow then swaps it."
			onpointerdown={startPress}
			onpointermove={movePress}
			onpointerup={endPress}
			onpointercancel={endPress}
			onkeydown={pressKey}
		>
			{#if selected !== null}
				<span class="cell-mark picked" style:--row={rowOf(selected)} style:--column={columnOf(selected)}></span>
			{/if}
			{#if cursor !== null}
				<span class="cell-mark cursor" style:--row={rowOf(cursor)} style:--column={columnOf(cursor)}></span>
			{/if}
			{#each stage.sprites as sprite (sprite.id)}
				{@const cell = cellOf(sprite.row, sprite.column)}
				{@const isPulled = press?.cell === cell && !sprite.leaving}
				<div
					class="piece {sprite.motion}"
					class:leaving={sprite.leaving}
					class:pulled={isPulled}
					class:lifted={sprite.lifted}
					style:--row={sprite.row}
					style:--column={sprite.column}
					style:--pull-x={isPulled ? pull.x : 0}
					style:--pull-y={isPulled ? pull.y : 0}
					style:--move-ms="{sprite.moveMs}ms"
					style:--delay="{sprite.delay}ms"
				>
					<div class="piece-in" class:pop={sprite.leaving === 'pop'} class:gather={sprite.leaving === 'gather'} class:born={sprite.born} class:picked={selected === cell && !sprite.leaving} class:hint={hint.includes(cell) && !sprite.leaving}>
						<PieceArt stone={sprite.piece.stone} special={sprite.piece.special} />
					</div>
				</div>
			{/each}
			{#key temple.floods}
				{#if temple.floods > floodsBefore}<div class="moon-sweep"></div>{/if}
			{/key}
		</div>
	</div>
	<!-- Not inside the board, so the light can fly off it. -->
	<canvas class="sparks" bind:this={canvas}></canvas>
	<div class="popups">
		{#each stage.popups as popup (popup.id)}
			<div class="popup" style:--row={popup.row} style:--column={popup.column} style:--size={popup.size}>{popup.text}</div>
		{/each}
	</div>
</div>
