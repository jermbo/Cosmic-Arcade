<script lang="ts">
	import { farmProgress, jojaProgress } from '../../core/farm.ts';
	import type { Farm } from '../../core/farm.ts';
	import { link, router } from '../../state/route.svelte.ts';
	import { store } from '../../state/save.svelte.ts';
	import Meter from '../parts/Meter.svelte';
	import PageHead from '../parts/PageHead.svelte';
	import PixelIcon from '../parts/PixelIcon.svelte';

	const progressOf = (farm: Farm) => (farm.route === 'joja' ? jojaProgress(farm) : farmProgress(farm));
	const kindOf = (farm: Farm) => (farm.route === 'joja' ? 'Joja' : `Community Center, ${farm.bundleSet} bundles`);

	function open(farm: Farm) {
		store.openFarm(farm.id);
		router.go('bundles');
	}
</script>

<div class="stack">
	<PageHead title="My farms" />
	<ul class="grid">
		{#each store.farms as farm (farm.id)}
			{@const progress = progressOf(farm)}
			{@const isActive = farm.id === store.farm?.id}
			<li class="farm panel" class:farm--active={isActive}>
				<button class="farm__open" type="button" onclick={() => open(farm)}>
					<PixelIcon name="barn" size={40} />
					<span class="farm__text">
						<strong class="farm__name">{farm.name}</strong>
						<span class="soft small">{kindOf(farm)}</span>
						<span class="farm__line"><span class="farm__meter"><Meter done={progress.done} needed={progress.needed} label="Progress of {farm.name}" /></span>{progress.done}/{progress.needed}</span>
					</span>
				</button>
				<div class="farm__foot">
					{#if isActive}<span class="tag tag--done">Open now</span>{/if}
					<a class="farm__edit" href={link('farm-edit', farm.id)}>Change <span class="visually-hidden">{farm.name}</span></a>
				</div>
			</li>
		{/each}
	</ul>
	<p><a class="button button--main" href={link('farm-new')}>Add a farm</a></p>
</div>

<style>
	.farm__open {
		display: flex;
		align-items: center;
		gap: 0.9rem;
		width: 100%;
		padding: 0.9rem 1rem 0.5rem;
		border: 0;
		background: none;
		text-align: start;
	}

	.farm__text {
		flex: 1;
		display: grid;
		gap: 0.2rem;
		min-width: 0;
	}

	.farm__name {
		font: 600 1.25rem/1.2 var(--font-title);
		overflow-wrap: anywhere;
	}

	.farm__line {
		display: flex;
		align-items: center;
		gap: 0.6rem;
		font-weight: 600;
	}

	.farm__meter {
		flex: 1;
	}

	.farm__foot {
		display: flex;
		align-items: center;
		min-height: var(--touch);
		padding: 0 1rem 0.25rem;
	}

	.farm__edit {
		display: grid;
		align-items: center;
		min-height: var(--touch);
		margin-inline-start: auto;
		padding-inline: 0.75rem;
		font-weight: 600;
	}
</style>
