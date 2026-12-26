<script lang="ts">
	// Horde night: break blocks by hand, or let the horde do it, and see what is left.
	import { costOf } from '../../engine/cost.ts';
	import { materialOf, isBlock, block } from '../../engine/cell.ts';
	import type { Hit } from '../../engine/horde.ts';
	import { MAX_HITS } from '../../engine/horde.ts';
	import { store } from '../../state/designs.svelte.ts';
	import { settings } from '../../state/settings.svelte.ts';
	import { workspace } from '../../state/workspace.svelte.ts';
	import { zombies } from '../../state/zombies.svelte.ts';
	import Icon from '../parts/Icon.svelte';
	import { count, materialsText, numberText, placeText } from '../words.ts';

	const lost = $derived([...zombies.broken, ...zombies.fell]);
	const repair = $derived.by(() => {
		const cells = lost.map((index) => store.open.grid.cells[index]);
		// Only what is there now has to be built again, not a later upgrade.
		return costOf(cells.map((cell) => (isBlock(cell) ? block(materialOf(cell, workspace.stage)) : cell)), settings.data);
	});
	const hit = $derived<Hit | null>(zombies.horde?.hits[zombies.hitCount - 1] ?? null);
	const damageDone = $derived(zombies.horde?.hits.slice(0, zombies.hitCount).reduce((sum, { hitPoints }) => sum + hitPoints, 0) ?? 0);

	const WHY: Record<Hit['why'], string> = {
		'in-the-way': 'It is in the way.',
		'near-the-landing': 'It is near the place where they land after a fall.',
		'no-way-up': 'They cannot get to you, so they hit what is near.',
	};
	const ending = $derived.by(() => {
		const { horde } = zombies;
		if (!horde || zombies.hitCount < horde.hits.length) return '';
		if (horde.end === 'player-falls') return 'The floor under you is gone.';
		if (horde.end === 'still-stands') return `After ${MAX_HITS} blocks, you still stand.`;
		return horde.hits.length ? 'Now the way is open, and nothing else is in it.' : 'The way to you is open, so they break nothing.';
	});
</script>

<section class="stack">
	<div aria-live="polite">
		<p class="damage__lead">{lost.length ? `${count(lost.length, 'block')} lost` : 'Nothing is broken'}</p>
		{#if zombies.fell.length}<p>{count(zombies.broken.length, 'broken block')} took {count(zombies.fell.length, 'more', 'more')} down.</p>{/if}
	</div>

	{#if zombies.horde}
		<div class="damage__run">
			{#if hit}
				<p><strong>Hit {zombies.hitCount} of {zombies.horde.hits.length}:</strong> {placeText(store.open.grid.size, hit.broken)}. {WHY[hit.why]} {hit.fell.length ? `${count(hit.fell.length, 'block falls', 'blocks fall')} with it.` : 'Nothing falls.'}</p>
				<p class="mute">{numberText(damageDone)} hit points of damage so far.</p>
			{/if}
			{#if ending}<p class="damage__end">{ending}</p>{/if}
			{#if zombies.horde.hits.length > 1}
				<div class="row">
					<button class="btn" disabled={zombies.hitCount <= 1} onclick={() => zombies.showHits(zombies.hitCount - 1)}><Icon name="left" />Back</button>
					<button class="btn btn--go" disabled={zombies.hitCount >= zombies.horde.hits.length} onclick={() => zombies.showHits(zombies.hitCount + 1)}>Next hit<Icon name="right" /></button>
				</div>
			{/if}
		</div>
	{/if}

	{#if lost.length}
		<p><strong>To repair:</strong> {materialsText(repair.first, settings.data) || 'nothing to gather'}.</p>
	{/if}
	<div class="row">
		<button class="btn btn--go" disabled={store.open.spot === null || zombies.isSearching} onclick={() => zombies.runHorde()}><Icon name="play" />Let the horde in</button>
		{#if lost.length}<button class="btn" onclick={() => zombies.repair()}><Icon name="repair" />Repair all</button>{/if}
	</div>
	{#if store.open.spot === null}<p class="is-warn">First choose where you stand, in Routes.</p>{/if}
	<p class="mute">Tap a block to break it yourself. “Let the horde in” breaks the blocks that zombies are most likely to hit, one at a time. Your saved base does not change.</p>
</section>

<style>
	.damage__lead {
		font: 700 1.7rem/1.05 var(--head);
	}

	.damage__run {
		display: grid;
		gap: 0.6rem;
		padding: 0.7rem;
		border: var(--edge);
		border-radius: var(--corner);
		background: var(--soft);
	}

	.damage__end {
		font: 700 1.25rem/1.15 var(--head);
	}
</style>
