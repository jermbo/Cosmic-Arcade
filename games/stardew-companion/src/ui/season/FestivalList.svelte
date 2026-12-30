<script lang="ts">
	import type { Festival } from '../../core/types.ts';
	import PixelIcon from '../parts/PixelIcon.svelte';
	import RowList from '../parts/RowList.svelte';

	let { festivals }: { festivals: Festival[] } = $props();
</script>

<RowList entries={festivals} key={(festival) => festival.id}>
	{#snippet row(festival)}
		<div class="festival" id={festival.id}>
			<PixelIcon name="flag" size={36} />
			<div>
				<h3 class="festival__name">{festival.name}</h3>
				<p><strong>{festival.to > festival.from ? `Days ${festival.from} to ${festival.to}` : `Day ${festival.from}`}</strong>{festival.time ? `, ${festival.time}` : ''}</p>
				{#if festival.place}<p class="soft">{festival.place}</p>{/if}
			</div>
		</div>
	{/snippet}
</RowList>

<style>
	.festival {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		min-height: 3.5rem;
		padding: 0.6rem 0.75rem;
		line-height: 1.4;
	}

	.festival__name {
		font: 700 1rem/1.4 var(--font-body);
	}
</style>
