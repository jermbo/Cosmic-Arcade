<script lang="ts">
	// The frame of the Design, Zombies and Build screens.
	// Wide: the plan and the 3D view side by side, with the panel next to them.
	// Narrow: one of the two, with the controls under the thumb. The panel is in a sheet.
	import type { Snippet } from 'svelte';
	import { look } from '../../state/look.svelte.ts';
	import { workspace } from '../../state/workspace.svelte.ts';
	import Segments from './Segments.svelte';

	interface Props {
		map: Snippet;
		model: Snippet;
		/** Under the views on a phone. */
		dock: Snippet;
		/** Next to the views on a wide screen. */
		panel: Snippet;
		/** Over the views on a wide screen. */
		strip?: Snippet;
	}
	const { map, model, dock, panel, strip }: Props = $props();
</script>

{#if look.isWide}
	<div class="bench bench--wide">
		{#if strip}<div class="bench__strip">{@render strip()}</div>{/if}
		<div class="bench__view">{@render map()}</div>
		<div class="bench__view">{@render model()}</div>
		<aside class="bench__panel">{@render panel()}</aside>
	</div>
{:else}
	<div class="bench">
		<div class="bench__view">
			{#if workspace.view === 'map'}{@render map()}{:else}{@render model()}{/if}
			<div class="bench__switch">
				<Segments label="View" value={workspace.view} options={[{ value: 'map', label: 'Plan' }, { value: 'model', label: '3D' }]} choose={(view) => (workspace.view = view)} />
			</div>
		</div>
		<div class="bench__dock">{@render dock()}</div>
	</div>
{/if}

<style>
	.bench {
		display: grid;
		grid-template-rows: minmax(0, 1fr) auto;
		height: 100%;
	}

	.bench--wide {
		grid-template: auto minmax(0, 1fr) / minmax(0, 1fr) minmax(0, 1fr) 20rem;
	}

	.bench__strip {
		grid-column: 1 / -1;
		padding: 0.6rem 0.75rem;
		border-bottom: var(--edge);
		background: var(--panel);
	}

	.bench__view {
		position: relative;
		grid-row: 1;
	}

	.bench--wide .bench__view {
		grid-row: 2;
	}

	.bench--wide .bench__view + .bench__view {
		border-left: var(--edge);
	}

	.bench__switch {
		position: absolute;
		top: 0.6rem;
		right: 0.6rem;
	}

	.bench__dock {
		padding: 0.6rem;
		border-top: var(--edge);
		background: var(--panel);
	}

	.bench__panel {
		grid-row: 2;
		padding: 1rem 0.9rem 2rem;
		border-left: var(--edge);
		background: var(--panel);
		overflow-y: auto;
	}
</style>
