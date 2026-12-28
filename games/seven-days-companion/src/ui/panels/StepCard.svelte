<script lang="ts">
	// One step of the build guide: what to do, how many, and the big buttons.
	import { SHAPES } from '../../config/blocks.ts';
	import { tiltName } from '../../engine/orient.ts';
	import { firstMaterial, isBlock, lastMaterial, shapeOf } from '../../engine/cell.ts';
	import { costOf } from '../../engine/cost.ts';
	import { layerName } from '../../engine/grid.ts';
	import type { Step, StepKind } from '../../engine/guide.ts';
	import { analysis } from '../../state/analysis.svelte.ts';
	import { construction } from '../../state/construction.svelte.ts';
	import { store } from '../../state/designs.svelte.ts';
	import { settings } from '../../state/settings.svelte.ts';
	import Icon from '../parts/Icon.svelte';
	import LevelRow from './LevelRow.svelte';
	import { count, fittingsText } from '../words.ts';

	const NAMES: Record<StepKind, string> = { dig: 'dig', support: 'walls and pillars', span: 'floor or roof', hang: 'hanging blocks', fitting: 'fittings', upgrade: 'upgrade', 'take-out': 'take out' };
	const step = $derived(construction.step);
	const isDone = $derived(step ? construction.isDone(step) : false);

	function listOf(open: Step): string {
		const { grid } = store.open;
		if (open.kind === 'dig') return count(open.cells.length, 'block of earth', 'blocks of earth');
		if (open.kind === 'take-out') return count(open.cells.length, 'old block');
		const cells = open.cells.map(({ index }) => grid.cells[index]);
		if (open.kind === 'fitting') return fittingsText(costOf(cells, settings.data).fittings);
		const amounts = new Map<string, { amount: number; one: string; many: string }>();
		for (const cell of cells) {
			if (!isBlock(cell)) continue;
			const material = settings.data.materials[open.kind === 'upgrade' ? lastMaterial(cell) : firstMaterial(cell)].name.toLowerCase();
			const shape = SHAPES[shapeOf(cell)];
			const lies = tiltName(cell) && ` (${tiltName(cell)})`;
			const key = `${material} ${shape.name}${lies}`;
			const known = amounts.get(key) ?? { amount: 0, one: `${material} ${shape.name.toLowerCase()}${lies}`, many: `${material} ${shape.plural}${lies}` };
			known.amount++;
			amounts.set(key, known);
		}
		return [...amounts.values()].map(({ amount, one, many }) => count(amount, one, many)).join(', ');
	}

	/** Only for the steps where the order matters. */
	const HELP: Partial<Record<StepKind, string>> = {
		span: 'Start with the 1s. Upgrade each block before you go further out.',
		hang: 'They hang from the blocks above. Start with the 1s.',
		upgrade: 'The blocks are there already. Make them stronger.',
		'take-out': 'These are not in the new base. Take them out last.',
	};
</script>

<section class="step" aria-live="polite">
	<LevelRow />
	{#if !step}
		<h2>{analysis.guide ? 'Nothing to build yet' : 'Planning the steps…'}</h2>
		{#if analysis.guide}<p>{analysis.guideStart ? `Day ${store.open.day} is the same as day ${store.dayBefore?.day}. Change it in Build first.` : 'Make a base in Build first.'}</p>{/if}
	{:else}
		<div>
			<p class="step__count">Step {construction.at + 1} of {construction.steps.length}, {construction.isFinished ? 'all done!' : `${Math.floor(construction.progress * 100)}% built`}</p>
			<h2>{construction.isComingBack ? 'Come back to level' : 'Level'} {layerName(step.z)}, {NAMES[step.kind]}{#if step.trips > 1}{' '}<span class="step__trip">trip {step.trip} of {step.trips}</span>{/if}</h2>
		</div>
		<p class="step__list">{listOf(step)}</p>
		{#if HELP[step.kind]}<p>{HELP[step.kind]}</p>{/if}
		{#if step.falls}
			<p class="step__warning">Put a temporary pillar under this step. {count(step.falls, 'block falls', 'blocks fall')} until later steps are done.</p>
		{/if}
		{#if analysis.guide?.floating.length}
			<p class="step__warning">{count(analysis.guide.floating.length, 'block touches', 'blocks touch')} nothing, so the guide leaves them out.</p>
		{/if}
		<div class="step__buttons">
			<button class="btn btn--icon" disabled={construction.at === 0} onclick={() => construction.goTo(construction.at - 1)} aria-label="Step before"><Icon name="left" /></button>
			<button class="btn btn--go step__done" onclick={() => construction.finishStep()}><Icon name="check" />{isDone ? 'Not done yet' : 'Done, next step'}</button>
			<button class="btn btn--icon" disabled={construction.at >= construction.steps.length - 1} onclick={() => construction.goTo(construction.at + 1)} aria-label="Next step"><Icon name="right" /></button>
		</div>
	{/if}
</section>

<style>
	.step {
		display: grid;
		gap: 0.55rem;
	}

	.step__count {
		font: 600 1rem/1.2 var(--head);
		color: var(--mute);
	}

	.step h2 {
		font-size: 1.65rem;
	}

	.step__trip {
		font-size: 1.1rem;
		color: var(--mute);
	}

	.step__list {
		font: 600 1.25rem/1.2 var(--head);
	}

	.step__warning {
		padding-left: 0.7rem;
		border-left: 4px solid #e5352b;
		color: var(--danger);
		font-weight: 600;
	}

	.step__buttons {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr) auto;
		gap: 0.5rem;
	}

	.step__buttons .btn {
		min-height: 56px;
		min-width: 56px;
	}

	.step__done {
		padding-inline: 0.4rem;
		font-size: 1.15rem;
		white-space: nowrap;
	}
</style>
