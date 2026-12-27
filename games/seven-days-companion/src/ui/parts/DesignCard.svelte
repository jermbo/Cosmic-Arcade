<script lang="ts">
	// One saved base with the picture and the numbers of its last day.
	import { addUp } from '../../engine/cost.ts';
	import { standOf } from '../../engine/save.ts';
	import type { Design } from '../../engine/save.ts';
	import { store } from '../../state/designs.svelte.ts';
	import type { Line } from '../../state/designs.svelte.ts';
	import { settings } from '../../state/settings.svelte.ts';
	import type { Summary } from '../../worker/jobs.ts';
	import { count, numberText } from '../words.ts';
	import DesignPicture from './DesignPicture.svelte';

	interface Props {
		line: Line;
		/** About the last day. */
		summary?: Summary;
		isOpen: boolean;
		open: (design: Design) => void;
	}
	const { line, summary, isOpen, open }: Props = $props();
	const last = $derived(line.days.at(-1)!);
	let isDeleting = $state(false);

	function remove() {
		if (isDeleting) store.removeLine(line);
		else isDeleting = true;
	}

	function standsText({ cost, falls, close }: Summary): string {
		if (!cost.blocks) return 'empty';
		if (falls) return `${numberText(falls)} fall`;
		return close ? 'yes, close' : 'yes';
	}

	function routeText({ route }: Summary): string {
		if (!route) return 'not set';
		if (!route.arrives) return 'no way in';
		return route.breaks ? `breaks ${route.breaks}` : count(route.steps, 'step');
	}
</script>

<li class={['card', isOpen && 'card--open']}>
	<button class="card__picture" onclick={() => open(last)} aria-label="Open {line.name}, day {last.day}"><DesignPicture grid={last.grid} stand={standOf(last)} /></button>
	<div class="card__body">
		<h3>{line.name}</h3>
		<div class="row">
			{#each line.days as design (design.id)}<button class="btn" aria-pressed={design.id === store.open.id} onclick={() => open(design)}>Day {design.day}</button>{/each}
		</div>
		{#if summary}
			<dl>
				<div><dt>Stands</dt><dd class={summary.falls ? 'is-danger' : summary.close ? 'is-warn' : 'is-safe'}>{standsText(summary)}</dd></div>
				<div><dt>Zombie route</dt><dd>{routeText(summary)}</dd></div>
				<div><dt>Longest fall</dt><dd>{summary.route?.drop ? count(summary.route.drop, 'block') : 'none'}</dd></div>
				<div><dt>Blocks</dt><dd>{numberText(summary.cost.blocks)}</dd></div>
				{#each addUp(summary.cost.first, summary.cost.upgrades) as amount, material (material)}
					<div><dt>{settings.data.materials[material].addName}</dt><dd>{numberText(amount)}</dd></div>
				{/each}
			</dl>
		{:else}
			<p class="mute">Checking…</p>
		{/if}
		<div class="row">
			<button class="btn" onclick={() => store.duplicate(line)}>Duplicate</button>
			<button class="btn" onclick={remove}>{isDeleting ? 'Yes, delete' : 'Delete'}</button>
		</div>
	</div>
</li>

<style>
	.card {
		display: grid;
		grid-template-rows: auto 1fr;
		border: var(--edge);
		border-radius: var(--corner);
		background: var(--panel);
		box-shadow: var(--lift);
		overflow: hidden;
	}

	.card--open {
		outline: 4px solid var(--hi);
		outline-offset: -2px;
	}

	.card__picture {
		display: block;
		width: 100%;
		padding: 0;
		border: 0;
		border-bottom: var(--edge);
		background: var(--sky);
		cursor: pointer;
	}

	.card__body {
		display: grid;
		gap: 0.7rem;
		align-content: space-between;
		padding: 0.8rem;
	}

	h3 {
		font-size: 1.35rem;
		overflow-wrap: anywhere;
	}

	dl {
		margin: 0;
	}

	dl div {
		display: flex;
		justify-content: space-between;
		gap: 0.8rem;
		padding: 0.22rem 0;
		border-bottom: 1px solid color-mix(in srgb, var(--mute) 35%, transparent);
	}

	dt {
		color: var(--mute);
	}

	dd {
		margin: 0;
		font: 700 1.1rem/1.3 var(--head);
	}
</style>
