<script lang="ts">
	import type { Leaving } from '../../core/seasons.ts';
	import type { Festival } from '../../core/types.ts';
	import { glow } from '../../motion/check-moves.ts';
	import Fold from '../parts/Fold.svelte';
	import FestivalList from './FestivalList.svelte';
	import LastChance from './LastChance.svelte';
	import MonthGrid from './MonthGrid.svelte';

	/** The month, with everything that happens in it. */
	let { festivals, leaving }: { festivals: Festival[]; leaving: Leaving[] } = $props();

	async function jumpTo(festival: Festival) {
		const row = document.getElementById(festival.id);
		if (!row) return;
		const section = row.closest('details')!;
		section.open = true;
		// When it was closed, it first grows to its full height.
		await Promise.allSettled(section.getAnimations({ subtree: true }).map((growth) => growth.finished));
		row.scrollIntoView({ block: 'center' });
		glow(row);
	}
</script>

<div class="festivals">
	<MonthGrid onfestival={jumpTo} />

	<div class="stack">
		<Fold id="festivals" title="Festivals" count={festivals.length}><FestivalList {festivals} /></Fold>
		{#if leaving.length > 0}<LastChance {leaving} />{/if}
	</div>
</div>

<style>
	.festivals {
		display: grid;
		gap: var(--gap);
		align-items: start;
	}

	@container page (width > 44rem) {
		.festivals {
			grid-template-columns: minmax(18rem, 5fr) 6fr;
		}
	}
</style>
