<script lang="ts">
	import { bundleData, itemById } from '../../core/data.ts';
	import { allTasks, hasRandomItems, pickedInSlot, shownCount, toggleRemixBundle, toggleRemixItem, unpickedCount } from '../../core/farm.ts';
	import type { Farm } from '../../core/farm.ts';
	import type { Bundle, RemixSlot } from '../../core/types.ts';
	import { router } from '../../state/route.svelte.ts';
	import { store } from '../../state/save.svelte.ts';
	import Fold from '../parts/Fold.svelte';
	import PageHead from '../parts/PageHead.svelte';
	import { taskAmount } from '../task-text.ts';

	let { farm }: { farm: Farm } = $props();

	const open = $derived(unpickedCount(farm));
	const bundleById = new Map(bundleData.remixed.bundles.map((bundle) => [bundle.id, bundle]));

	/** Only the places where farms differ: a choice of bundles, or random items. */
	const rooms = bundleData.rooms
		.map((room) => ({ room, slots: bundleData.remixed.slots.filter((slot) => slot.room === room.id && (hasChoice(slot) || slot.bundles.some((id) => hasRandomItems(bundleById.get(id)!)))) }))
		.filter(({ slots }) => slots.length > 0);

	function hasChoice(slot: RemixSlot): boolean {
		return slot.bundles.length > slot.count;
	}

	const pickedItems = (bundle: Bundle) => farm.remix.items[bundle.id] ?? [];

	function done() {
		router.swap('bundles');
	}
</script>

<div class="stack">
	<PageHead title="Pick your bundles">
		<p class="soft">Look in your Community Center and pick what you see. You can skip a room and come back later.</p>
	</PageHead>

	{#each rooms as { room, slots } (room.id)}
		<Fold id="remix-{room.id}" title={room.name} isOnGround>
			<div class="remix__room">
			{#each slots as slot (slot.bundles[0])}
				{const picked = $derived(pickedInSlot(farm, slot))}
				<div class="panel panel--padded remix__slot">
					{#if hasChoice(slot)}
						<p class="remix__ask"><strong>{slot.count === 1 ? 'Which one do you have?' : `Which ${slot.count} do you have?`}</strong> <span class={['tag', picked.length === slot.count && 'tag--done']}>{picked.length}/{slot.count}</span></p>
						<div class="wrap">
							{#each slot.bundles as id (id)}
								{const isPicked = $derived(farm.remix.bundles.includes(id))}
								<button class="chip" type="button" aria-pressed={isPicked} disabled={!isPicked && slot.count > 1 && picked.length === slot.count} onclick={() => store.updateFarm(toggleRemixBundle(farm, slot, id))}>{bundleById.get(id)?.name}</button>
							{/each}
						</div>
					{/if}
					{#each picked.filter(hasRandomItems) as bundle (bundle.id)}
						{const chosen = $derived(pickedItems(bundle))}
						{const isFull = $derived(chosen.length >= shownCount(bundle))}
						<div class="remix__items">
							<p class="remix__ask"><strong>{bundle.name}:</strong> which {shownCount(bundle)} items? <span class={['tag', isFull && 'tag--done']}>{chosen.length}/{shownCount(bundle)}</span></p>
							<div class="wrap">
								{#each allTasks(bundle) as task (task.key)}
									{const isPicked = $derived(chosen.includes(task.key))}
									{const canSwap = $derived(bundle.rows[task.choice].length > 1)}
									<button class="chip" type="button" aria-pressed={isPicked} disabled={!isPicked && isFull && !canSwap} onclick={() => store.updateFarm(toggleRemixItem(farm, bundle, task.key))}>
										{itemById.get(task.item)?.name}{task.count > 1 ? ` ×${task.count}` : ''}
									</button>
								{/each}
							</div>
						</div>
					{/each}
				</div>
			{/each}
			</div>
		</Fold>
	{/each}

	<div class="remix__done">
		<button class="button button--main" type="button" onclick={done}>{open > 0 ? `Done for now (${open} left)` : 'Done'}</button>
	</div>
</div>

<style>
	.remix__room,
	.remix__slot,
	.remix__items {
		display: grid;
		gap: 0.6rem;
	}

	.remix__items + .remix__items,
	.wrap + .remix__items {
		margin-top: 0.4rem;
		padding-top: 0.8rem;
		border-top: 2px solid var(--line);
	}

	.remix__ask {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.25rem 0.5rem;
	}

	.chip:disabled {
		opacity: 0.5;
		cursor: default;
	}

	/* It stays in reach of the thumb while you go through the rooms. */
	.remix__done {
		position: sticky;
		bottom: 0.5rem;
		display: grid;
	}
</style>
