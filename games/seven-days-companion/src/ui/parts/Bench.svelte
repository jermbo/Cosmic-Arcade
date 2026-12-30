<script lang="ts">
	// The frame of the Build, Test and Construction screens: the views of the base with the controls around them.
	// Wide: a panel next to the views. Narrow: the controls are under the thumb, and the panel is in a sheet.
	import type { Snippet } from 'svelte';
	import { look } from '../../state/look.svelte.ts';
	import { workspace } from '../../state/workspace.svelte.ts';
	import type { View } from '../../state/workspace.svelte.ts';
	import Segments from './Segments.svelte';

	interface Props {
		map: Snippet;
		model: Snippet;
		/** The base from the front, the right, the back or the left. */
		sides?: Snippet;
		/** On top of the views, at the left. */
		corner?: Snippet;
		/** Under the views on a phone. */
		dock: Snippet;
		/** Next to the views on a wide screen. */
		panel: Snippet;
		/** Over the views on a wide screen. */
		strip?: Snippet;
	}
	const { map, model, sides, corner, dock, panel, strip }: Props = $props();

	const options = $derived<{ value: View; label: string }[]>([
		{ value: 'model', label: '3D' },
		{ value: 'map', label: 'Plan' },
		...(sides ? [{ value: 'sides' as const, label: 'Sides' }] : []),
		...(look.isWide ? [{ value: 'both' as const, label: 'Both' }] : []),
	]);
</script>

<div class={['bench', look.isWide && 'bench--wide']}>
	{#if look.isWide && strip}<div class="bench__strip">{@render strip()}</div>{/if}
	<div class="bench__views">
		{#if workspace.view === 'both'}
			<div class="bench__view">{@render map()}</div>
			<div class="bench__view">{@render model()}</div>
		{:else}
			<div class="bench__view">
				{#if workspace.view === 'map'}{@render map()}{:else if workspace.view === 'sides'}{@render sides?.()}{:else}{@render model()}{/if}
			</div>
		{/if}
		<div class="bench__top">
			<div class="bench__corner">{@render corner?.()}</div>
			<Segments label="View" value={workspace.view} {options} choose={(view) => (workspace.view = view)} />
		</div>
	</div>
	{#if look.isWide}
		<aside class="bench__panel">{@render panel()}</aside>
	{:else}
		<div class="bench__dock">{@render dock()}</div>
	{/if}
</div>

<style>
	.bench {
		display: grid;
		grid-template: 'views' minmax(0, 1fr) 'dock' auto / minmax(0, 1fr);
		height: 100%;
	}

	.bench--wide {
		grid-template: 'strip strip' auto 'views panel' minmax(0, 1fr) / minmax(0, 1fr) 21rem;
	}

	.bench__strip {
		grid-area: strip;
		padding: 0.5rem 0.75rem;
		border-bottom: var(--edge);
		background: var(--panel);
	}

	.bench__views {
		grid-area: views;
		position: relative;
		display: grid;
		grid-auto-flow: column;
		grid-auto-columns: minmax(0, 1fr);
		grid-template-rows: minmax(0, 1fr);
	}

	.bench__view {
		position: relative;
	}

	.bench__view + .bench__view {
		border-left: var(--edge);
	}

	/* The room between the buttons belongs to the view behind it. */
	.bench__top {
		position: absolute;
		inset: 0.6rem 0.6rem auto;
		display: flex;
		align-items: start;
		justify-content: space-between;
		gap: 0.5rem;
		pointer-events: none;
	}

	.bench__top > :global(*) {
		pointer-events: auto;
	}

	.bench__top > :global(.segments) {
		flex: none;
	}

	.bench__corner {
		pointer-events: none;
	}

	.bench__corner > :global(*) {
		pointer-events: auto;
	}

	.bench__dock {
		grid-area: dock;
		padding: 0.6rem;
		border-top: var(--edge);
		background: var(--panel);
	}

	.bench__panel {
		grid-area: panel;
		padding: 1rem 0.9rem 2rem;
		border-left: var(--edge);
		background: var(--panel);
		overflow-y: auto;
	}
</style>
