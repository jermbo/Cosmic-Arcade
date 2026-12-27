<script lang="ts">
	import { paintItem } from '../../art/item-art.ts';
	import { ownItemPictures } from '../../art/own-pictures.ts';
	import type { Item } from '../../core/types.ts';
	import PaintedPicture from './PaintedPicture.svelte';

	let { item, size = '2rem' }: { item: Item; size?: string } = $props();
</script>

<PaintedPicture shapes={paintItem(item)} own={ownItemPictures.get(item.id)} {size} />
