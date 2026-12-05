<!--
	Mozzi: four tiles, one of each color, with a face across them. It follows the
	theme and the tile style, so it always matches the board.

	Mozzi watches the picked tile, wiggles when a tile is set, hops the tile of the
	color you just used, winces at a clash, talks while it gives a hint, dozes when
	you leave it alone, and bursts apart and back when the window is mended.
-->
<script module lang="ts">
	export type MozziMood = 'idle' | 'happy' | 'squish' | 'wince' | 'no' | 'think' | 'talk' | 'cheer' | 'sleep';

	/** Eye direction toward a tile, seen from below the board. */
	export const lookAt = (cell: number) => ({ x: ((cell % 4) - 1.5) / 1.5, y: -0.6 + (Math.floor(cell / 4) - 1.5) / 4 });
</script>

<script lang="ts">
	interface Props {
		mood: MozziMood;
		/** Where the eyes look, each -1..1 (left/up to right/down). */
		look?: { x: number; y: number };
		size?: number;
		/** A tile color that hops, and a counter so the same color can hop again. */
		hop?: { color: number; n: number } | null;
		onClick?: () => void;
		label?: string;
	}

	let { mood, look = { x: 0, y: 0 }, size = 48, hop, onClick, label }: Props = $props();
</script>

{#snippet body()}<span class="mz-body">{#each [0, 1, 2, 3] as k (hop && hop.color === k ? `t${k}-${hop.n}` : `t${k}`)}<span class="mz-t k{k} t{k}{hop && hop.color === k ? ' hop' : ''}"></span>{/each}</span><span class="mz-face"><span class="mz-eye l"><i></i></span><span class="mz-eye r"><i></i></span><span class="mz-cheek l"></span><span class="mz-cheek r"></span><span class="mz-mouth"></span></span>{/snippet}

{#if onClick}
	<button class="mozzi mood-{mood}" style:--mz="{size}px" style:--lx={String(look.x)} style:--ly={String(look.y)} onclick={onClick} aria-label={label ?? 'Mozzi'}>{@render body()}</button>
{:else}
	<span class="mozzi mood-{mood}" style:--mz="{size}px" style:--lx={String(look.x)} style:--ly={String(look.y)} aria-hidden="true">{@render body()}</span>
{/if}
