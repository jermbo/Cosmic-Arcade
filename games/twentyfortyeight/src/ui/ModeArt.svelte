<!-- A tiny picture of each mode, drawn with the player's own tile colors. -->
<script lang="ts">
	import { tileColor } from '../app/tiles.ts';
	import type { TileSet } from '../app/tiles.ts';
	import type { ModeId } from '../core/types.ts';
	import { ICONS } from './icons.ts';

	let { mode, set }: { mode: ModeId; set: TileSet } = $props();
</script>

{#snippet tile(value: number, x: number, y: number, size: number)}
	<rect {x} {y} width={size} height={size} rx={size * 0.24} class="art-tile" style:fill={tileColor(set, value)} />
	<text x={x + size / 2} y={y + size / 2} font-size={size * (value > 9 ? 0.5 : 0.6)} class="art-text">{value}</text>
{/snippet}

{#snippet board(x: number, y: number, w: number, h: number)}
	<rect {x} {y} width={w} height={h} rx="9" class="art-board" />
{/snippet}

<svg viewBox="0 0 72 60" class="mode-art" aria-hidden="true">
	{#if mode === 'classic'}
		{@render board(9, 3, 54, 54)}
		{@render tile(2, 13, 7, 21)}
		{@render tile(4, 38, 7, 21)}
		{@render tile(8, 13, 32, 21)}
		{@render tile(16, 38, 32, 21)}
	{:else if mode === 'orders'}
		<rect x="6" y="8" width="34" height="44" rx="6" class="art-paper" />
		<path d="M 13 40 H 33 M 13 46 H 26" class="art-line" />
		{@render tile(32, 14, 14, 18)}
		{@render tile(32, 40, 22, 26)}
		<path d="M 53 16 V 5 M 48 10 L 53 5 L 58 10" class="art-arrow" />
	{:else if mode === 'grow'}
		{@render board(8, 4, 38, 38)}
		{@render tile(4, 11, 7, 15)}
		{@render tile(8, 28, 7, 15)}
		{@render tile(2, 11, 24, 15)}
		{@render tile(32, 28, 24, 15)}
		<rect x="50" y="4" width="15" height="38" rx="6" class="art-ghost" />
		<rect x="8" y="46" width="38" height="11" rx="5" class="art-ghost" />
	{:else if mode === 'frost'}
		{@render tile(2, 17, 11, 38)}
		<rect x="17" y="11" width="38" height="38" rx="9" class="art-ice" />
		<path d="M 21 33 L 40 13 M 38 47 L 53 30" class="art-ice-line" />
	{:else if mode === 'twins'}
		{@render board(3, 13, 31, 34)}
		{@render board(38, 13, 31, 34)}
		{@render tile(4, 6, 16, 12)}
		{@render tile(16, 19, 31, 12)}
		{@render tile(4, 41, 16, 12)}
		{@render tile(8, 54, 31, 12)}
	{:else}
		<rect x="17" y="11" width="38" height="38" rx="9" class="art-wild" />
		<path d={ICONS.wild} transform="translate(22 16) scale(1.17)" class="art-star" />
	{/if}
</svg>
