<script lang="ts">
	// A sheet of paper in the printed book.
	import type { Snippet } from 'svelte';
	import type { PartId } from './parts.ts';
	import { PARTS } from './parts.ts';

	let {
		part,
		title,
		number,
		kicker,
		className,
		children,
	}: { part: PartId; title?: string; number?: number; kicker?: string; className?: string; children: Snippet } = $props();
	const name = $derived(PARTS[part].name);
	const color = $derived(PARTS[part].color);
</script>

<section class="sheet{className ? ` ${className}` : ''}" style="--part: {color}" aria-label={title ?? name}>
	<div class="paper">
		{#if title}
			<header class="head">
				<span class="tab">{name}</span>
				{#if kicker}
					<p class="kicker">{kicker}</p>
				{/if}
				<h2>{title}</h2>
			</header>
		{/if}
		<div class="content">{@render children()}</div>
		{#if number !== undefined}
			<footer class="folio"><span>Today's Specials</span><b>{number}</b></footer>
		{/if}
	</div>
</section>
