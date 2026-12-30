<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { Item } from '../../core/types.ts';
	import { link } from '../../state/route.svelte.ts';
	import ItemPicture from './ItemPicture.svelte';
	import PictureRow from './PictureRow.svelte';

	/** `children` go under the name, and `detail` below them. With none of the two, the row shows where to get the item. */
	let { item, words, detail, children }: { item: Item; words?: string; detail?: string; children?: Snippet } = $props();

	const lastLine = $derived(detail || (children ? undefined : (item.source ?? 'Source unknown')));
</script>

<PictureRow href={link('item', item.id)} name={item.name} {words} detail={lastLine} {children}>
	{#snippet picture()}<ItemPicture {item} />{/snippet}
</PictureRow>
