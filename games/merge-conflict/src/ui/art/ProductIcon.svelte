<script lang="ts">
	import type { ProductId } from '#catalog';
	import type { Component } from 'svelte';
	import Snoozely from './products/Snoozely.svelte';
	import Honkable from './products/Honkable.svelte';
	import Quackmind from './products/Quackmind.svelte';
	import Ghostmeet from './products/Ghostmeet.svelte';
	import Sockchain from './products/Sockchain.svelte';
	import Cloudherd from './products/Cloudherd.svelte';

	let { id, size = 48 }: { id: ProductId; size?: number } = $props();

	/** One drawing for each product. A new product needs a file in products/ and a line here. */
	const ART: Record<ProductId, Component> = {
		snoozely: Snoozely,
		honkable: Honkable,
		quackmind: Quackmind,
		ghostmeet: Ghostmeet,
		sockchain: Sockchain,
		cloudherd: Cloudherd,
	};

	const Art = $derived(ART[id]);
</script>

<svg class="product-icon" width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
	<Art />
</svg>

<style>
	.product-icon {
		flex: none;
		overflow: visible;
		stroke: var(--art-line);
		stroke-width: 2.2;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
</style>
