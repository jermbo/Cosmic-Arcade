<script lang="ts">
	import { joja } from '../../core/data.ts';
	import { JOJA_MEMBERSHIP, jojaProgress } from '../../core/farm.ts';
	import type { Farm } from '../../core/farm.ts';
	import { checkProject } from '../check-off.ts';
	import CheckRow from './CheckRow.svelte';
	import Count from './Count.svelte';
	import Meter from './Meter.svelte';
	import RowList from './RowList.svelte';

	let { farm }: { farm: Farm } = $props();

	const progress = $derived(jojaProgress(farm));
	const projects = [{ id: JOJA_MEMBERSHIP, name: 'Joja membership', description: 'Turns the Community Center into a Joja Warehouse.', price: joja.membership }, ...joja.projects];
</script>

<div class="stack">
	<header class="joja__head">
		<h1>Joja projects</h1>
		<p><strong><Count value={progress.done} /></strong> of {progress.needed} paid</p>
		<div class="joja__meter"><Meter done={progress.done} needed={progress.needed} label="Joja projects paid" /></div>
		<p class="joja__left soft">{progress.isComplete ? 'All paid.' : `${progress.goldLeft.toLocaleString('en')}g to go`}</p>
	</header>
	<RowList entries={projects} key={(project) => project.id}>
		{#snippet row(project)}
			<CheckRow checked={farm.jojaDone.includes(project.id)} label="{project.name} paid" onchange={(box) => checkProject(farm, project.id, box)}>
				<div class="joja__project">
					<span class="joja__line"><strong class="task__name">{project.name}</strong> <span class="tag">{project.price.toLocaleString('en')}g</span></span>
					<span class="soft small">{project.description}</span>
				</div>
			</CheckRow>
		{/snippet}
	</RowList>
</div>

<style>
	.joja__head {
		display: grid;
		grid-template-columns: 1fr auto;
		align-items: baseline;
		gap: 0.4rem 1rem;
	}

	.joja__meter,
	.joja__left {
		grid-column: 1 / -1;
	}

	.joja__project {
		display: grid;
		gap: 0.15rem;
		padding: 0.6rem 0.9rem 0.6rem 0;
	}

	.joja__line {
		display: flex;
		flex-wrap: wrap;
		gap: 0.25rem 0.6rem;
	}
</style>
