<script lang="ts">
	import { itemById } from '../../core/data.ts';
	import { bundleProgress, farmTasks, filterTasks, hasRandomItems, isChecked, PAID, shownCount } from '../../core/farm.ts';
	import type { Farm, TaskFilter } from '../../core/farm.ts';
	import type { Bundle } from '../../core/types.ts';
	import { link } from '../../state/route.svelte.ts';
	import { view } from '../../state/view.svelte.ts';
	import { checkTask } from '../check-off.ts';
	import { taskAmount } from '../task-text.ts';
	import CheckRow from './CheckRow.svelte';
	import Count from './Count.svelte';
	import ItemPicture from './ItemPicture.svelte';
	import Meter from './Meter.svelte';
	import PixelIcon from './PixelIcon.svelte';
	import SeasonTags from './SeasonTags.svelte';

	let { farm, bundle, filter }: { farm: Farm; bundle: Bundle; filter: TaskFilter } = $props();

	const progress = $derived(bundleProgress(farm, bundle));
	const tasks = $derived(filterTasks(farm, bundle, filter));
	const listed = $derived(farmTasks(farm, bundle).length);
	const isFiltered = $derived(filter.stillNeeded || filter.season !== null || Boolean(filter.words));
	const fold = $derived(`bundle-${bundle.id}`);
	// With a filter on, the matching items are the answer, so they show without a tap.
	const isOpen = $derived(isFiltered || (view.folds[fold] ?? false));
	/** The rows are made when you open the bundle for the first time. Then they stay, so it can also close with a move. */
	let hasRows = $state(false);
	$effect.pre(() => {
		if (isOpen) hasRows = true;
	});
	const isUnpicked = $derived(farm.bundleSet === 'remixed' && hasRandomItems(bundle) && listed > shownCount(bundle));

	function keep(open: boolean) {
		if (!isFiltered) view.folds[fold] = open;
	}

	const toggle = (key: string, box: Element) => checkTask(farm, bundle, key, box);
</script>

{#if bundle.gold}
	<article class="bundle panel" id={fold}>
		<CheckRow checked={progress.isComplete} label="{bundle.name} gold paid" onchange={(box) => toggle(PAID, box)}>
			<span class="bundle__gold"><PixelIcon name="coin" /> <strong class="task__name">Pay {bundle.gold.toLocaleString('en')}g</strong></span>
		</CheckRow>
	</article>
{:else}
	<details class="bundle panel fold" id={fold} bind:open={() => isOpen, keep}>
		<summary class="fold__summary bundle__toggle">
			<PixelIcon name={progress.isComplete ? 'star' : 'bundle'} size={28} />
			<h3 class="bundle__name">{bundle.name}</h3>
			<span class={['tag', progress.isComplete && 'tag--done']}>{#if progress.isComplete}Done{:else}<span><Count value={progress.done} />/{progress.needed}</span>{/if}</span>
			<!-- The tag already says it in words. -->
			<span class="bundle__meter" aria-hidden="true"><Meter done={progress.done} needed={progress.needed} label="{bundle.name} items done" /></span>
		</summary>
		{#if hasRows}
			{#if isUnpicked}
				<p class="bundle__note soft small">Your farm shows {shownCount(bundle)} of these. <a href={link('farm-setup', farm.id)}>Pick them</a></p>
			{:else if listed > bundle.pick}
				<p class="bundle__note soft small">You need any {bundle.pick} of these {listed}.</p>
			{/if}
			<ul>
				{#each tasks as task (task.key)}
					{const item = $derived(itemById.get(task.item)!)}
					<li class="bundle__row">
						<CheckRow checked={isChecked(farm, bundle.id, task.key)} isDim={progress.isComplete} label={item.name} onchange={(box) => toggle(task.key, box)}>
							<a class="task" href={link('item', item.id)}>
								<span class="task__picture" data-part="picture"><ItemPicture {item} /></span>
								<span class="task__line">
									<span class="task__name" data-part="name">{item.name}</span>
									{#if taskAmount(task)}<span class="tag">{taskAmount(task)}</span>{/if}
									<SeasonTags seasons={item.seasons} />
								</span>
								<span class="soft task__source">{task.source ?? item.source ?? 'Source unknown'}</span>
							</a>
						</CheckRow>
					</li>
				{/each}
			</ul>
			{#if bundle.reward}
				{const reward = $derived(itemById.get(bundle.reward.item))}
				{#if reward}<p class="bundle__note small">Reward: <a href={link('item', reward.id)}>{reward.name}</a>{bundle.reward.count > 1 ? ` ×${bundle.reward.count}` : ''}</p>{/if}
			{/if}
		{/if}
	</details>
{/if}

<style>
	.bundle {
		position: relative;
		scroll-margin-top: 0.75rem;
	}

	.bundle__name {
		flex: 1;
		font: 500 1.15rem/1.15 var(--font-title);
	}

	.bundle__meter {
		flex-basis: 100%;
		padding-bottom: 0.3rem;
	}

	.bundle__note {
		padding: 0.6rem 0.9rem;
	}

	.bundle__row {
		border-top: 2px solid var(--line);
	}

	.bundle__row:last-child {
		margin-bottom: 0.6rem;
		border-bottom: 2px solid var(--line);
	}

	.bundle__gold {
		display: flex;
		align-items: center;
		gap: 0.6rem;
	}

	.task {
		display: grid;
		grid-template-columns: auto 1fr;
		align-content: center;
		align-items: center;
		gap: 0.2rem 0.7rem;
		min-height: 3.25rem;
		padding: 0.5rem 0.9rem 0.5rem 0;
		color: inherit;
		text-decoration: none;
	}

	.task__picture {
		grid-row: span 2;
	}

	.task__line {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.25rem 0.5rem;
	}

	.task__name {
		font-weight: 700;
	}

	.task__source {
		font-size: 0.875rem;
		line-height: 1.35;
	}
</style>
