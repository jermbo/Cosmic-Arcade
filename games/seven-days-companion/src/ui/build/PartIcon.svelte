<script lang="ts">
	// A picture of what is in the hand: a whole part, or one block.
	import type { Held } from '../../engine/build/hand.ts';
	import { block, EMPTY, fitting } from '../../engine/cell.ts';
	import { hand } from '../../state/build/hand.svelte.ts';
	import { settings } from '../../state/settings.svelte.ts';
	import { workspace } from '../../state/workspace.svelte.ts';
	import Icon from '../parts/Icon.svelte';
	import ShapeIcon from '../parts/ShapeIcon.svelte';
	import { blocksOfKind, blocksOfSaved, drawBlocks } from './part-picture.ts';

	const { held, size = 56 }: { held: Held; size?: number } = $props();
	let canvas = $state<HTMLCanvasElement | null>(null);

	/** The cell of a single block. Null for all that is more than one. */
	const single = $derived.by((): number | null => {
		if (held.kind === 'earth') return EMPTY;
		if (held.kind !== 'block') return null;
		return 'fitting' in held ? fitting(held.fitting) : block(workspace.material, held.shape);
	});

	$effect(() => {
		const context = canvas?.getContext('2d');
		if (!canvas || !context || held.kind === 'block' || held.kind === 'earth' || held.kind === 'plates') return;
		const { materials } = settings.data;
		const ratio = Math.min(2, devicePixelRatio);
		canvas.width = canvas.height = size * ratio;
		context.scale(ratio, ratio);
		drawBlocks(context, size, held.kind === 'saved' ? blocksOfSaved(held.part, materials) : blocksOfKind(held.kind, hand.now.styleOf(held.kind), workspace.material, materials));
	});
</script>

{#if held.kind === 'plates'}
	<span class="part-icon part-icon--plates" style:width="{size}px" style:height="{size}px"><Icon name="wrap" size={size * 0.7} /></span>
{:else if single !== null}
	<ShapeIcon cell={single} {size} />
{:else}
	<canvas class="part-icon" bind:this={canvas} style:width="{size}px" style:height="{size}px" aria-hidden="true"></canvas>
{/if}

<style>
	.part-icon {
		flex: none;
	}

	.part-icon--plates {
		display: grid;
		place-items: center;
	}
</style>
