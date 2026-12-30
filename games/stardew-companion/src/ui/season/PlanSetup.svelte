<script lang="ts">
	import { MAX_GOLD } from '../../core/plan.ts';
	import type { Plan } from '../../core/plan.ts';
	import { switchSkill } from '../../core/skills.ts';
	import { store } from '../../state/save.svelte.ts';
	import NumberField from '../parts/NumberField.svelte';
	import DayPicker from './DayPicker.svelte';

	/** Where you are in the game: the day, your gold, the shops that are open to you and your skills. */
	const id = $props.id();
	const plan = $derived(store.plan);
	const set = (change: Partial<Plan>) => store.setPlan({ ...plan, ...change });
	/** Every season starts on a Monday. */
	const isWednesday = $derived(plan.day % 7 === 3);
</script>

<section class="setup panel panel--padded" aria-label="Your day and your gold">
	<DayPicker season={store.season} day={plan.day} onday={(day) => set({ day })} />
	{#if isWednesday}<p class="soft small">It is Wednesday. Pierre's shop is closed, unless your Community Center is done.</p>{/if}
	<div class="setup__gold">
		<label for={id}>I have</label>
		<NumberField {id} value={plan.gold} most={MAX_GOLD} onnumber={(gold) => set({ gold })} />
		<span>gold</span>
	</div>
	<div class="setup__facts" role="group" aria-label="What is true for you">
		<button class="chip" type="button" aria-pressed={plan.isLaterYear} onclick={() => set({ isLaterYear: !plan.isLaterYear })}>Year 2+</button>
		<button class="chip" type="button" aria-label="Desert unlocked" aria-pressed={plan.hasDesert} onclick={() => set({ hasDesert: !plan.hasDesert })}>Desert</button>
		<button class="chip" type="button" aria-pressed={plan.skills.includes('tiller')} onclick={() => set({ skills: switchSkill(plan.skills, 'tiller') })}>Tiller</button>
		<button class="chip" type="button" aria-pressed={plan.skills.includes('agriculturist')} onclick={() => set({ skills: switchSkill(plan.skills, 'agriculturist') })}>Agriculturist</button>
	</div>
</section>

<style>
	.setup {
		display: grid;
		gap: 0.75rem;
	}

	/* The first three fit on one line of a 360px phone, also when they are on. */
	.setup__facts {
		display: flex;
		flex-wrap: wrap;
		gap: 0.25rem;
	}

	.setup__facts .chip {
		padding-inline: 0.5rem;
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
