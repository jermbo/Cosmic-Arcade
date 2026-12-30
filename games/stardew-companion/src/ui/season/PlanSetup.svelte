<script lang="ts">
	import { MAX_GOLD } from '../../core/plan.ts';
	import type { Plan } from '../../core/plan.ts';
	import { store } from '../../state/save.svelte.ts';
	import NumberField from '../parts/NumberField.svelte';
	import DayPicker from './DayPicker.svelte';
	import GameFacts from './GameFacts.svelte';

	/** When you plant, your gold, and what is true in your game. */
	const id = $props.id();
	const plan = $derived(store.plan);
	const set = (change: Partial<Plan>) => store.setPlan({ ...plan, ...change });
	/** Every season starts on a Monday. */
	const isWednesday = $derived(plan.day % 7 === 3);
</script>

<section class="setup panel panel--padded" aria-label="Your day and your gold">
	<DayPicker season={store.season} day={plan.day} onday={(day) => set({ day })} />
	{#if isWednesday}<p class="soft small">It is a Wednesday. Pierre's shop is closed, unless your Community Center is done.</p>{/if}
	<div class="setup__gold">
		<label for={id}>I have</label>
		<NumberField {id} value={plan.gold} most={MAX_GOLD} onnumber={(gold) => set({ gold })} />
		<span>gold</span>
	</div>
</section>
<GameFacts />

<style>
	.setup {
		display: grid;
		gap: 0.75rem;
	}

	.setup__gold {
		display: grid;
		grid-template-columns: auto minmax(0, 9rem) auto;
		align-items: center;
		justify-content: start;
		gap: 0.6rem;
		font-weight: 600;
	}
</style>
