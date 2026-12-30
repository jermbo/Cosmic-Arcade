<script lang="ts">
	import { readSourceParts } from '../../core/sources.ts';
	import type { SourcePart } from '../../core/sources.ts';
	import { link } from '../../state/route.svelte.ts';

	/** Where to get an item. A name that has a page here is a link. */
	let { source }: { source: string } = $props();

	const hrefOf = ({ item, animal }: SourcePart) => (animal ? link('animal', animal.id) : item && link('item', item.id));
</script>

{#each readSourceParts(source) as part, at (at)}{#if hrefOf(part)}<a href={hrefOf(part)}>{part.text}</a>{:else}{part.text}{/if}{/each}
