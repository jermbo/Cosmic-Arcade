<script lang="ts">
	import { isOpen, needsFor } from '../../core/farm.ts';
	import { fishIn, skyFor, specialIn } from '../../core/seasons.ts';
	import type { Item } from '../../core/types.ts';
	import { move } from '../../motion/transitions.ts';
	import { cue } from '../../sound/cues.ts';
	import { store } from '../../state/save.svelte.ts';
	import { view } from '../../state/view.svelte.ts';
	import ItemRow from '../parts/ItemRow.svelte';
	import PixelIcon from '../parts/PixelIcon.svelte';
	import RowList from '../parts/RowList.svelte';
	import AllYear from './AllYear.svelte';
	import { fishText } from './fish-text.ts';
	import NeedTags from './NeedTags.svelte';
	import SkyTag from './SkyTag.svelte';

	const season = $derived(store.season);
	const fish = $derived(fishIn(season));
	const hasBundles = $derived(store.farm?.route === 'community');
	const isWanted = (item: Item) => store.farm !== null && needsFor(store.farm, item.id).some(isOpen);
	const isShown = (item: Item) => (!view.fishInRain || skyFor(item) === 'rain') && (!view.fishForBundles || !hasBundles || isWanted(item));
	const now = $derived(fish.now.filter(isShown));
	const always = $derived(fish.always.filter(isShown));

	function flip(filter: 'fishInRain' | 'fishForBundles') {
		cue.toggle(!view[filter]);
		move('glide', () => (view[filter] = !view[filter]));
	}
</script>

<div class="wrap" data-sound="none" role="group" aria-label="Filter">
	<button class="chip" type="button" aria-pressed={view.fishInRain} onclick={() => flip('fishInRain')}><PixelIcon name="rain" size={20} />Needs rain</button>
	{#if hasBundles}<button class="chip" type="button" aria-pressed={view.fishForBundles} onclick={() => flip('fishForBundles')}><PixelIcon name="bundle" size={20} />For my bundles</button>{/if}
</div>

{#if now.length > 0}
	<RowList entries={now} key={(item) => item.id}>
		{#snippet row(item)}
			{@const special = specialIn(item, season)}
			<ItemRow {item} detail={fishText(item)}>
				<span class="wrap tags">
					<SkyTag fish={item} />
					{#if special}<span class="tag tag--special">{special}</span>{/if}
					<NeedTags {item} />
				</span>
			</ItemRow>
		{/snippet}
	</RowList>
{:else}
	<p class="panel panel--padded">No special {season} fish with this filter.</p>
{/if}
<AllYear items={always} detail={fishText} />
