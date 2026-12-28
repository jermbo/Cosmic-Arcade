<script lang="ts">
	// One sample base. Its days show how it grows, before the player takes it.
	import type { Sample, SampleDay } from '../../engine/samples.ts';
	import { settings } from '../../state/settings.svelte.ts';
	import { askEach } from '../../worker/client.ts';
	import DesignPicture from './DesignPicture.svelte';
	import Segments from './Segments.svelte';

	const { sample, use }: { sample: Sample; use: (days: SampleDay[]) => void } = $props();
	let days = $state.raw<SampleDay[] | null>(null);
	let chosen = $state<number | null>(null);
	// The last day is the best picture of what it becomes.
	const at = $derived(chosen ?? sample.days.length - 1);

	const useLabel = $derived(['Use this base', 'Use this base, both days'][sample.days.length - 1] ?? `Use this base, all ${sample.days.length} days`);

	$effect(() => {
		let isOld = false;
		void askEach('sample', sample.id, settings.data).then((built) => {
			if (!isOld) days = built;
		});
		return () => (isOld = true);
	});
</script>

<li class="sample">
	<div class="sample__picture">{#if days}<DesignPicture grid={days[at].grid} stand={days[at].spots[0].index} />{/if}</div>
	<div class="sample__body">
		<h3>{sample.name}</h3>
		<p>{sample.about}</p>
		{#if sample.days.length > 1}
			<div class="row"><span class="sample__label">Day</span><Segments label="Horde day" value={at} options={sample.days.map(({ day }, position) => ({ value: position, label: String(day) }))} choose={(position) => (chosen = position)} /></div>
		{/if}
		<p class="mute"><strong>Day {sample.days[at].day}.</strong> {sample.days[at].note}</p>
		<p class="sample__riff"><strong>Try this.</strong> {sample.riff}</p>
	</div>
	<div class="sample__use">
		<button class="btn btn--go" disabled={!days} onclick={() => days && use(days)}>{useLabel}</button>
	</div>
</li>

<style>
	.sample {
		display: grid;
		grid-template-rows: auto 1fr auto;
		border: var(--edge);
		border-radius: var(--corner);
		background: var(--panel);
		box-shadow: var(--lift);
		overflow: hidden;
	}

	.sample__picture {
		aspect-ratio: 48 / 34;
		border-bottom: var(--edge);
		background: var(--sky);
	}

	.sample__body {
		display: grid;
		gap: 0.6rem;
		align-content: start;
		padding: 0.8rem;
	}

	.sample__body h3 {
		font-size: 1.35rem;
	}

	.sample__riff {
		padding-top: 0.6rem;
		border-top: var(--edge);
	}

	.sample__use {
		display: grid;
		padding: 0 0.8rem 0.8rem;
	}

	.sample__label {
		font: 600 1.05rem/1 var(--head);
		color: var(--mute);
	}
</style>
