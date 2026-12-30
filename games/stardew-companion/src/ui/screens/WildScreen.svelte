<script lang="ts">
	import { plantsIn, wildIn } from '../../core/seasons.ts';
	import type { Item } from '../../core/types.ts';
	import { store } from '../../state/save.svelte.ts';
	import { hasWords } from '../../core/words.ts';
	import { wordsOn } from '../../state/view.svelte.ts';
	import { growthText } from '../growth-text.ts';
	import Fold from '../parts/Fold.svelte';
	import ItemRow from '../parts/ItemRow.svelte';
	import LookEverywhere from '../parts/LookEverywhere.svelte';
	import PageHead from '../parts/PageHead.svelte';
	import RowList from '../parts/RowList.svelte';
	import WildFood from '../season/WildFood.svelte';

	const season = $derived(store.season);
	const words = $derived(wordsOn('wild'));
	const isFound = ({ name, source }: Item) => hasWords(words, name, source ?? '');
	const wild = $derived(wildIn(season));
	const now = $derived(wild.now.filter(isFound));
	const always = $derived(wild.always.filter(isFound));
	const trees = $derived(plantsIn(season).trees.filter(isFound));
</script>

<div class="stack">
	<PageHead title="Wild food and trees">{#if !words}<p class="soft">What you can pick up outside in {season}.</p>{/if}</PageHead>
	<WildFood {now} {always} {words} />
	{#if trees.length > 0}
		<Fold id="trees" title="Trees with fruit in {season}" count={trees.length} isFound={words !== ''}>
			<RowList entries={trees} key={(item) => item.id} isWide>
				{#snippet row(item)}
					<ItemRow {item} {words} detail={item.source ?? undefined}>
						{#if item.growth?.days}<span class="wrap tags"><span class="tag">{growthText(item.growth)} to grow</span></span>{/if}
					</ItemRow>
				{/snippet}
			</RowList>
		</Fold>
	{/if}
	<LookEverywhere {words} isEmpty={now.length + always.length + trees.length === 0} />
</div>
