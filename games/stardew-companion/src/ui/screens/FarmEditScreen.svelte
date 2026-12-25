<script lang="ts">
	import type { Farm } from '../../core/farm.ts';
	import { router } from '../../state/route.svelte.ts';
	import { store } from '../../state/save.svelte.ts';
	import FarmForm from '../parts/FarmForm.svelte';
	import PageHead from '../parts/PageHead.svelte';

	let { farm }: { farm: Farm } = $props();
	let isAsking = $state(false);

	function remove() {
		const { id } = farm;
		router.swap('farms');
		store.deleteFarm(id);
	}
</script>

<div class="stack">
	<PageHead title="Change {farm.name}" />
	<FarmForm {farm} />
	<section class="panel panel--padded farm-edit__delete">
		{#if isAsking}
			<p><strong>Delete {farm.name}?</strong> Its progress is gone for good.</p>
			<div class="wrap">
				<button class="button button--plain" type="button" onclick={() => (isAsking = false)}>Keep it</button>
				<button class="button" type="button" onclick={remove}>Delete it</button>
			</div>
		{:else}
			<button class="button button--plain" type="button" onclick={() => (isAsking = true)}>Delete this farm</button>
		{/if}
	</section>
</div>

<style>
	.farm-edit__delete {
		display: grid;
		gap: 0.6rem;
		justify-items: start;
		max-width: 40rem;
		margin-top: 1rem;
	}
</style>
