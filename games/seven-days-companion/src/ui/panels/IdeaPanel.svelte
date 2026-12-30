<script lang="ts">
	// Makes a new base from a few choices. The open one stays as it is.
	import { FALLS, IDEA_CHOICES, randomOptions } from '../../engine/ideas.ts';
	import type { IdeaOptions } from '../../engine/ideas.ts';
	import { PLOT_SIZES, START_SIZE } from '../../engine/grid.ts';
	import { store } from '../../state/designs.svelte.ts';
	import { router } from '../../state/router.svelte.ts';
	import { settings } from '../../state/settings.svelte.ts';
	import { workspace } from '../../state/workspace.svelte.ts';
	import { askEach } from '../../worker/client.ts';
	import Icon from '../parts/Icon.svelte';

	let options = $state<IdeaOptions>({ type: 'horde', plan: 'square', storeys: 2, roof: 'flat', way: 'ramp', fall: 14, material: 2 });
	let plotSize = $state<number>(START_SIZE);
	let isBusy = $state(false);

	function open() {
		workspace.reset();
		router.go('build');
	}

	async function make() {
		isBusy = true;
		try {
			store.addIdea(await askEach('idea', $state.snapshot(options), settings.data));
			open();
		} finally {
			isBusy = false;
		}
	}

	function surprise() {
		options = randomOptions();
		void make();
	}

	function startEmpty() {
		store.addEmpty(plotSize);
		open();
	}
</script>

{#snippet choices(label: string, key: 'type' | 'plan' | 'roof' | 'way')}
	<label>{label}
		<select class="field" bind:value={options[key]} disabled={key === 'way' && options.type === 'home'}>
			{#each Object.entries(IDEA_CHOICES[key]) as [value, name] (value)}<option {value}>{name}</option>{/each}
		</select>
	</label>
{/snippet}

<section class="stack ideas">
	<div class="ideas__grid">
		{@render choices('Base type', 'type')}
		{@render choices('Floor plan', 'plan')}
		<label>Zombies fall, in blocks
			<select class="field" bind:value={options.fall}>
				{#each FALLS as fall (fall)}<option value={fall}>{fall ? `At least ${fall}` : 'On the ground'}</option>{/each}
			</select>
		</label>
		{@render choices('Way in', 'way')}
		<label>Storeys
			<select class="field" bind:value={options.storeys}><option value={1}>1</option><option value={2}>2</option><option value={3}>3</option></select>
		</label>
		{@render choices('Roof', 'roof')}
		<label>Material
			<select class="field" bind:value={options.material}>
				{#each settings.data.materials as material, position (material.name)}<option value={position}>{material.name}</option>{/each}
			</select>
		</label>
	</div>
	<div class="row">
		<button class="btn btn--go" disabled={isBusy} onclick={make}>{isBusy ? 'Building…' : 'Make this'}</button>
		<button class="btn" disabled={isBusy} onclick={surprise}><Icon name="spark" />Surprise me</button>
	</div>
	<div class="row ideas__empty">
		<label class="ideas__size">Or start empty
			<select class="field" bind:value={plotSize}>{#each PLOT_SIZES as size (size)}<option value={size}>{size} × {size}</option>{/each}</select>
		</label>
		<button class="btn" onclick={startEmpty}>Empty plot</button>
	</div>
</section>

<style>
	.ideas__grid {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(9.5rem, 1fr));
		gap: 0.7rem;
	}

	.ideas label {
		display: grid;
		gap: 0.25rem;
		font-size: 0.9375rem;
		color: var(--mute);
	}

	.ideas__empty {
		align-items: end;
		padding-top: 0.8rem;
		border-top: 1px solid color-mix(in srgb, var(--mute) 45%, transparent);
	}

	.ideas__size {
		width: 10rem;
	}
</style>
