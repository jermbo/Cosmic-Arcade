<script lang="ts">
	import type { Villager } from '../../core/types.ts';
	import { link } from '../../state/route.svelte.ts';
	import Avatar from './Avatar.svelte';

	let { villager }: { villager: Villager } = $props();
</script>

<a class="chip villager-chip" href={link('villager', villager.id)}>
	<span data-part="picture"><Avatar {villager} size="2rem" /></span>
	<span data-part="name">{villager.name}</span>
</a>

<style>
	.villager-chip {
		padding-inline-start: 0.5rem;
	}
</style>
