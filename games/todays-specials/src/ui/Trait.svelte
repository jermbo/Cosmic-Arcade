<script lang="ts">
	import type { Member } from '../core/book.ts';
	import Flipper from './Flipper.svelte';
	import PlayingCard from './PlayingCard.svelte';

	let {
		label,
		card,
		info,
		onCard,
	}: { label: string; card: Member['cls']; info: { name: string; line: string } | null; onCard: (c: NonNullable<Member['cls']>) => void } = $props();
</script>

<section class="trait">
	{#if card}
		<PlayingCard {card} small />
	{:else}
		<div class="pcard small blank" aria-hidden="true"></div>
	{/if}
	<div>
		<h3>{label}{#if info}{`: ${info.name}`}{/if}</h3>
		{#if info}
			<p>{info.line}</p>
		{/if}
		<Flipper label={card ? 'Flip again' : 'Flip'} className="btn small" {onCard} />
	</div>
</section>
