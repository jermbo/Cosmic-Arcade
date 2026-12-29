<script lang="ts">
	// Says what the two kinds of handles do. It shows only while there are both.
	import { holding } from '../../state/build/handles.svelte.ts';
	import Icon from '../parts/Icon.svelte';

	const showsBoth = $derived(Boolean(holding.handles && !holding.handles.isAdding && (holding.handles.plus || holding.handles.arrowsAdd)));
	const isGroup = $derived(holding.handles?.arrowsAdd ?? false);
</script>

{#if showsBoth}
	<p class="legend">
		{#if !isGroup}<span><i class="legend__change"><Icon name="move" size={13} /></i>White moves</span>{/if}
		<span><i class="legend__add"><Icon name="plus" size={13} /></i>{isGroup ? 'Pull green for more copies' : 'Green adds'}</span>
	</p>
{/if}

<style>
	.legend {
		display: flex;
		flex-wrap: wrap;
		gap: 0.2rem 0.9rem;
		font: 600 1rem/1.3 var(--head);
	}

	span {
		display: inline-flex;
		align-items: center;
		gap: 0.35rem;
		white-space: nowrap;
	}

	i {
		display: grid;
		place-items: center;
		width: 22px;
		height: 22px;
		border: 2px solid #14180f;
		color: #14180f;
	}

	.legend__change {
		border-radius: 50%;
		background: #fff;
	}

	.legend__add {
		border-radius: 6px;
		background: var(--hi);
	}
</style>
