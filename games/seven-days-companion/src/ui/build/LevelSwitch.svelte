<script lang="ts">
	// Goes up and down the levels. In 3D all levels are in sight until the player opens one.
	import { GROUND, layerName, LAYERS } from '../../engine/grid.ts';
	import { actions } from '../../state/build/actions.svelte.ts';
	import { workspace } from '../../state/workspace.svelte.ts';
	import Icon from '../parts/Icon.svelte';

	const showsAll = $derived(workspace.view === 'model' && !workspace.isCut);
	const heightText = $derived(workspace.layer === GROUND ? 'ground' : workspace.layer > GROUND ? `${workspace.layer - GROUND} up` : `${GROUND - workspace.layer} down`);
</script>

<div class="level" role="group" aria-label="Level">
	<button class="level__step" onclick={() => actions.stepLevel(1)} disabled={showsAll || workspace.layer === LAYERS - 1} aria-label="One level up"><Icon name="up" /></button>
	<p>{#if showsAll}All<small>levels</small>{:else}{layerName(workspace.layer)}<small>{heightText}</small>{/if}</p>
	<button class="level__step" onclick={() => actions.stepLevel(-1)} disabled={!showsAll && workspace.layer === 0} aria-label="One level down"><Icon name="down" /></button>
	{#if workspace.isCut && workspace.view !== 'map'}<button class="level__all" onclick={() => actions.setLevel(null)}>Show all</button>{/if}
</div>

<style>
	.level {
		position: absolute;
		right: 0.6rem;
		bottom: 0.6rem;
		display: grid;
		justify-items: center;
		width: 4.25rem;
		border: var(--edge);
		border-radius: var(--corner);
		background: var(--panel);
	}

	p {
		font: 700 1.35rem/1 var(--head);
		text-align: center;
	}

	small {
		display: block;
		font: 400 0.875rem/1.2 var(--body);
		color: var(--mute);
	}

	.level__step {
		display: grid;
		place-items: center;
		width: 100%;
		min-height: 44px;
		border: 0;
		background: none;
		cursor: pointer;
	}

	.level__step:disabled {
		opacity: 0.35;
		cursor: default;
	}

	.level__all {
		width: 100%;
		min-height: 40px;
		padding: 0;
		border: 0;
		border-top: var(--edge);
		background: var(--soft);
		font: 600 1rem/1 var(--head);
		cursor: pointer;
	}
</style>
