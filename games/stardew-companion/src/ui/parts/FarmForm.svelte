<script lang="ts">
	import { newFarm } from '../../core/farm.ts';
	import type { BundleSet, Farm, Route } from '../../core/farm.ts';
	import { router } from '../../state/route.svelte.ts';
	import { store } from '../../state/save.svelte.ts';
	import Choice from './Choice.svelte';

	/** With a farm, the form changes it. With none, it makes a new one. */
	let { farm }: { farm?: Farm } = $props();

	// The form starts with the farm's values and then goes its own way until you save.
	// svelte-ignore state_referenced_locally
	let name = $state(farm?.name ?? '');
	// svelte-ignore state_referenced_locally
	let route = $state<Route>(farm?.route ?? 'community');
	// svelte-ignore state_referenced_locally
	let bundleSet = $state<BundleSet>(farm?.bundleSet ?? 'standard');

	function submit(event: SubmitEvent) {
		event.preventDefault();
		const shortName = name.trim();
		if (!shortName) return;
		if (farm) {
			store.updateFarm({ ...farm, name: shortName, route, bundleSet });
			router.back();
			return;
		}
		const made = newFarm(shortName, route, bundleSet);
		store.addFarm(made);
		if (route === 'community' && bundleSet === 'remixed') router.swap('farm-setup', made.id);
		else router.swap('bundles');
	}
</script>

<form class="farm-form stack" onsubmit={submit}>
	<label class="farm-form__name">
		<span class="farm-form__label">Farm name</span>
		<input class="field" bind:value={name} required maxlength="30" autocomplete="off" placeholder="Farm name" />
	</label>
	<Choice
		legend="Which way are you going?"
		bind:value={route}
		options={[
			{ value: 'community', label: 'Community Center', note: 'Check off bundles' },
			{ value: 'joja', label: 'Joja', note: 'Check off paid projects' },
		]}
	/>
	{#if route === 'community'}
		<Choice
			legend="Which bundles?"
			bind:value={bundleSet}
			options={[
				{ value: 'standard', label: 'Standard', note: 'The normal game' },
				{ value: 'remixed', label: 'Remixed', note: 'You turned this on when you made the farm' },
			]}
		/>
	{/if}
	<button class="button button--main farm-form__save" type="submit">{farm ? 'Save' : 'Add farm'}</button>
</form>

<style>
	.farm-form {
		max-width: 40rem;
		gap: 1.25rem;
	}

	.farm-form__label {
		display: block;
		padding-bottom: 0.5rem;
		font: 600 1.15rem/1.2 var(--font-title);
	}

	.farm-form__save {
		min-height: 3.25rem;
	}
</style>
