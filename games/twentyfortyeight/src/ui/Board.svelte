<!-- One board: the empty cells and the tiles on them. -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { TileSet } from '../app/tiles.ts';
	import type { ViewBoard, ViewTile } from './stage.svelte.ts';
	import TileView from './TileView.svelte';

	interface BoardProps {
		board: ViewBoard;
		set: TileSet;
		/** The id of the tile that is picked up for a swap. */
		held?: number | null;
		/** What a tap on this tile does, in words, or nothing. */
		tapLabel?: (tile: ViewTile) => string | undefined;
		onTap?: (tile: ViewTile) => void;
		/** Something on top of the board, such as the side picker. */
		children?: Snippet;
	}

	let { board, set, held, tapLabel, onTap, children }: BoardProps = $props();

	const cells = $derived(Array.from({ length: board.rows * board.cols }, (_, i) => i));

	/** The board in words, row by row. */
	const spoken = $derived(
		Array.from({ length: board.rows }, (_, row) =>
			Array.from({ length: board.cols }, (_, col) => {
				const t = board.tiles.find((x) => x.row === row && x.col === col);
				return !t ? 'empty' : `${t.wild ? 'wild' : t.value}${t.ice ? ' frozen' : ''}`;
			}).join(', '),
		).join('; '),
	);
</script>

<div class="board" role="group" aria-label={`Board. ${spoken}`} style:--rows={board.rows} style:--cols={board.cols}>
	<div class="cells" aria-hidden="true">
		{#each cells as i (i)}<span></span>{/each}
	</div>
	<div class="tiles">
		{#each board.tiles as tile (tile.id)}
			<TileView {tile} {set} held={tile.id === held} tapLabel={tapLabel?.(tile)} onTap={() => onTap?.(tile)} />
		{/each}
	</div>
	{@render children?.()}
</div>
