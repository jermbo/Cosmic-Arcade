<script lang="ts">
	import type { Villager } from '../../core/types.ts';
	import { link } from '../../state/route.svelte.ts';
	import Avatar from './Avatar.svelte';

	let { villager }: { villager: Villager } = $props();
</script>

<a class="chip villager-chip" href={link('villager', villager.id)}>
	<Avatar {villager} size="1.75rem" />
	{villager.name}
</a>

<style>
	.villager-chip {
		padding-inline-start: 0.5rem;
	}
</style>
