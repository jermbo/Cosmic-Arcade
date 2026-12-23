<!-- One tile on a board. -->
<script lang="ts">
	import { rankOf, tileColor } from '../app/tiles.ts';
	import type { TileSet } from '../app/tiles.ts';
	import Icon from './Icon.svelte';
	import type { ViewTile } from './stage.svelte.ts';

	interface TileProps {
		tile: ViewTile;
		set: TileSet;
		/** Picked up, waiting to trade places. */
		held?: boolean;
		/** What a tap does, in words. No words: the tile can't be tapped. */
		tapLabel?: string;
		onTap?: () => void;
	}

	let { tile, set, held = false, tapLabel, onTap }: TileProps = $props();

	/** Joins from this size up send out a ring. */
	const RING_FROM = 64;
	const digits = $derived(String(tile.value).length);
</script>

<div
	class={`tile ${tile.mark} ${tile.wild ? 'is-wild' : rankOf(tile.value)}${held ? ' held' : ''}`}
	style:--row={tile.row}
	style:--col={tile.col}
	style:--tile={tile.wild ? undefined : tileColor(set, tile.value)}
	style:--digits={digits}
>
	{#if tile.mark === 'join' && tile.value >= RING_FROM}<span class="ring"></span>{/if}
	<div class="face">
		{#if tile.ice}
			<svg class={`ice${tile.ice > 1 ? ' thick' : ''}`} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
				<path class="ice-body" d="M 0 0 H 100 V 100 H 0 Z" />
				<path class="ice-light" d="M 0 0 H 46 L 0 58 Z M 100 100 H 62 L 100 52 Z" />
				<path class="ice-edge" d="M 0 58 L 46 0 M 62 100 L 100 52 M 18 100 L 34 74 L 24 62" />
			</svg>
		{/if}
		<!-- After the ice, so a frozen number still reads. -->
		{#if tile.wild}<Icon name="wild" />{:else}<b>{tile.value}</b>{/if}
	</div>
	{#if tile.mark === 'crack'}
		{#each [0, 1, 2, 3, 4, 5] as i (i)}<span class="shard" style:--i={i}></span>{/each}
	{/if}
	{#if tapLabel}<button type="button" class="tap" aria-label={tapLabel} onclick={onTap}></button>{/if}
</div>
