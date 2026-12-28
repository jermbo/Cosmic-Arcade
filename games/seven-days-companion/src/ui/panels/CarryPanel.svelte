<script lang="ts">
	// What to carry for this step, what is in the chest, and what is still to gather.
	import { TRIP_SIZES } from '../../engine/save.ts';
	import { construction } from '../../state/construction.svelte.ts';
	import { store } from '../../state/designs.svelte.ts';
	import { settings } from '../../state/settings.svelte.ts';
	import Segments from '../parts/Segments.svelte';
	import { COMPASS, numberText } from '../words.ts';

	const CORNERS = ['Front left', 'Back left', 'Back right', 'Front right'];
	let isSure = $state(false);

	function setInHand(material: number, event: Event & { currentTarget: HTMLInputElement }) {
		construction.setInHand(material, Number(event.currentTarget.value) || 0);
	}

	function startAgain() {
		if (isSure) construction.startAgain();
		isSure = !isSure;
	}
</script>

<section class="stack">
	<table class="carry">
		<thead><tr><th scope="col"><span class="hidden-label">Material</span></th><th scope="col">This step</th><th scope="col">I have</th><th scope="col">Still to gather</th></tr></thead>
		<tbody>
			{#each settings.data.materials as material, position (material.name)}
				{#if construction.needed[position]}
					<tr>
						<th scope="row">{material.addName}</th>
						<td class="carry__now">{numberText(construction.carry[position])}</td>
						<td><input class="field field--number" type="number" min="0" inputmode="numeric" value={construction.inHand[position]} onchange={(event) => setInHand(position, event)} aria-label="How much {material.addName.toLowerCase()} I have" /></td>
						<td class={['carry__left', !construction.left[position] && 'is-safe']}>{construction.left[position] ? numberText(construction.left[position]) : 'enough'}</td>
					</tr>
				{/if}
			{/each}
		</tbody>
	</table>
	<p class="mute">When you finish a step, its materials come off what you have.</p>

	{#if store.dayBefore}
		<h3>What stands already</h3>
		<Segments label="What stands already" value={store.open.startsEmpty ? 'nothing' : 'before'} options={[{ value: 'before', label: `My base of day ${store.dayBefore.day}` }, { value: 'nothing', label: 'Nothing' }]} choose={(value) => store.change({ startsEmpty: value === 'nothing' })} />
	{/if}

	<h3>Where you start</h3>
	<div class="carry__grid">
		<label>Corner
			<select class="field" value={store.open.corner} onchange={(event) => store.change({ corner: Number(event.currentTarget.value) })}>
				{#each CORNERS as corner, position (corner)}<option value={position}>{corner}</option>{/each}
			</select>
		</label>
		<label>The back of the plan is
			<select class="field" value={store.open.facing} onchange={(event) => store.change({ facing: Number(event.currentTarget.value) })}>
				{#each COMPASS as direction, position (direction)}<option value={position}>{direction}</option>{/each}
			</select>
		</label>
	</div>

	<h3>Blocks in one step, at most</h3>
	<Segments label="Blocks in one step" value={settings.tripSize} options={TRIP_SIZES.map((size) => ({ value: size as number, label: size > 1000 ? 'All' : String(size) }))} choose={settings.setTripSize} />

	<button class="btn" onclick={startAgain}>{isSure ? 'Yes, clear all check marks' : 'Start the build again'}</button>
</section>

<style>
	.carry {
		width: 100%;
		border-collapse: collapse;
	}

	.carry th,
	.carry td {
		padding: 0.35rem 0 0.35rem 0.5rem;
		border-bottom: 1px solid color-mix(in srgb, var(--mute) 40%, transparent);
		text-align: right;
		font-variant-numeric: tabular-nums;
	}

	.carry thead th {
		font: 600 0.9375rem/1.1 var(--head);
		color: var(--mute);
	}

	.carry tbody th {
		padding-left: 0;
		text-align: left;
		font-weight: 400;
		line-height: 1.2;
	}

	.carry .field {
		width: 5.2rem;
	}

	.carry__now {
		font: 700 1.35rem/1 var(--head);
	}

	.carry__left {
		font: 600 1.1rem/1 var(--head);
	}

	.carry__grid {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(9rem, 1fr));
		gap: 0.6rem;
	}

	.carry__grid label {
		display: grid;
		gap: 0.25rem;
		font-size: 0.9375rem;
		color: var(--mute);
	}
</style>
