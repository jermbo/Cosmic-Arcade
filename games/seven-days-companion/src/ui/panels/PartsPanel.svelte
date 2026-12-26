<script lang="ts">
	// Ready parts and the player's own parts. A tap takes one in the hand.
	import type { Part } from '../../engine/edit.ts';
	import { readyParts } from '../../engine/parts.ts';
	import { store } from '../../state/designs.svelte.ts';
	import { look } from '../../state/look.svelte.ts';
	import { router } from '../../state/router.svelte.ts';
	import { settings } from '../../state/settings.svelte.ts';
	import { workspace } from '../../state/workspace.svelte.ts';
	import Icon from '../parts/Icon.svelte';

	const ready = $derived(readyParts(workspace.material));

	function take(part: Part) {
		const middle = store.open.grid.size >> 1;
		if (router.sheet) router.closeSheet();
		if (!look.isWide) workspace.view = 'map';
		workspace.startPlacing(part, { x: middle - (part.width >> 1), y: middle - (part.depth >> 1), z: workspace.layer });
	}
	const sizeOf = (part: Part) => `${part.width} × ${part.depth}, ${part.height} high`;
</script>

<section class="stack">
	<h2>Parts</h2>
	{#if settings.parts.length}
		<h3>Yours</h3>
		<ul class="parts">
			{#each settings.parts as part (part)}
				<li class="parts__own">
					<button class="btn" onclick={() => take(part)}><strong>{part.name}</strong><span>{sizeOf(part)}</span></button>
					<button class="btn btn--icon" onclick={() => settings.removePart(part)} aria-label="Delete {part.name}"><Icon name="trash" /></button>
				</li>
			{/each}
		</ul>
	{/if}
	<h3>Ready to use</h3>
	<ul class="parts">
		{#each ready as part (part.name)}
			<li><button class="btn" onclick={() => take(part)}><strong>{part.name}</strong><span>{sizeOf(part)}</span></button></li>
		{/each}
	</ul>
	<p class="mute">Ready parts use the material of your brush. To save your own, select a piece of the base and choose Save as part.</p>
</section>

<style>
	.parts {
		display: grid;
		gap: 0.45rem;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.parts .btn:first-child {
		display: flex;
		justify-content: space-between;
		width: 100%;
	}

	.parts__own {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
		gap: 0.45rem;
	}

	.parts span {
		font: 400 0.9rem/1.2 var(--body);
	}
</style>
