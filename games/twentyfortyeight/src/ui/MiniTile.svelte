<!-- A small still tile, for orders, goals, the logo and shop previews. Its size is the font size. -->
<script lang="ts">
	import { rankOf, tileColor } from '../app/tiles.ts';
	import type { TileSet } from '../app/tiles.ts';

	let { value, set, text }: { value: number; set: TileSet; text?: string } = $props();
	const label = $derived(text ?? String(value));
</script>

<span class={`mini ${rankOf(value)}`} style:--tile={tileColor(set, value)} style:--digits={label.length}><b>{label}</b></span>
