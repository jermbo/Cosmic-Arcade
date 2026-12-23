<!-- Grow: four plus buttons on the edges of the board. -->
<script lang="ts">
	import type { Dir } from '../core/types.ts';
	import Icon from './Icon.svelte';

	let { onPick }: { onPick: (side: Dir) => void } = $props();

	const SIDES: { side: Dir; label: string }[] = [
		{ side: 'up', label: 'Add a row on top' },
		{ side: 'left', label: 'Add a column on the left' },
		{ side: 'right', label: 'Add a column on the right' },
		{ side: 'down', label: 'Add a row at the bottom' },
	];
</script>

<div class="side-picker">
	{#each SIDES as { side, label } (side)}
		<button type="button" class={`side ${side}`} aria-label={label} onclick={() => onPick(side)}><Icon name="plus" size={28} /></button>
	{/each}
	<p>Pick a side to grow</p>
</div>
