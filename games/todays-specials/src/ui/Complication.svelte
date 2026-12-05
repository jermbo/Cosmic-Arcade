<script lang="ts">
	// Something went sideways: one flip on the complication table.
	import { onMount } from 'svelte';
	import type { Card } from '../core/deck.ts';
	import { complicationOf } from '../core/tables.ts';
	import { app } from './app.svelte.ts';
	import { spark } from './cards.svelte.ts';
	import Flipper from './Flipper.svelte';
	import Next from './Next.svelte';
	import PlayingCard from './PlayingCard.svelte';
	import Sheet from './Sheet.svelte';

	let { onClose }: { onClose: () => void } = $props();
	let card = $state.raw<Card | null>(null);
	const result = $derived(card && complicationOf(card));
	// Once, when the sheet opens.
	onMount(() => {
		if (!app.data.settings.ownDeck) card = spark();
	});
</script>

<Sheet title="Something went sideways" {onClose}>
	{#if card && result}
		<div class="encounter">
			<PlayingCard {card} />
			<div class="encounter-text">
				<p class="kicker">{result.kind}</p>
				<p class="big-text">{result.text}</p>
			</div>
		</div>
	{:else}
		<p>Let the universe decide what goes wrong.</p>
	{/if}
	<div class="row">
		{#if card}
			<Next onClick={onClose}>This happens</Next>
		{/if}
		<Flipper label={card ? 'Flip again' : 'Flip a card'} className={card ? 'btn big' : 'btn primary big'} onCard={(c) => (card = c)} />
	</div>
</Sheet>
