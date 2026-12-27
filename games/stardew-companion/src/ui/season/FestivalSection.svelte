<script lang="ts">
	import { festivalsIn } from '../../core/data.ts';
	import { leavingAfter } from '../../core/seasons.ts';
	import type { Festival } from '../../core/types.ts';
	import { glow } from '../../motion/check-moves.ts';
	import { store } from '../../state/save.svelte.ts';
	import Fold from '../parts/Fold.svelte';
	import PixelIcon from '../parts/PixelIcon.svelte';
	import RowList from '../parts/RowList.svelte';
	import LastChance from './LastChance.svelte';
	import MonthGrid from './MonthGrid.svelte';

	const season = $derived(store.season);
	const festivals = $derived(festivalsIn(season));
	const leaving = $derived(leavingAfter(store.farm, season));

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
		<Fold id="festivals" title="Festivals" count={festivals.length}><RowList entries={festivals} key={(festival) => festival.id}>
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
		</RowList></Fold>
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
