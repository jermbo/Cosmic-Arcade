<script lang="ts">
	import type { Plan } from '../../core/plan.ts';
	import { switchSkill } from '../../core/skills.ts';
	import { store } from '../../state/save.svelte.ts';
	import Fold from '../parts/Fold.svelte';

	/** What is true in your game. You only change it when something new happens there, so it is closed at first. */
	const plan = $derived(store.plan);
	const set = (change: Partial<Plan>) => store.setPlan({ ...plan, ...change });

	const facts = $derived([
		{ name: 'Year 2 or later', note: "Pierre's shop sells more kinds of seeds.", isOn: plan.isLaterYear, flip: () => set({ isLaterYear: !plan.isLaterYear }) },
		{ name: 'The bus runs', note: 'You can go to the desert and shop at the Oasis.', isOn: plan.hasDesert, flip: () => set({ hasDesert: !plan.hasDesert }) },
		{ name: 'Tiller', note: 'A Farming skill. Your crops sell for 10% more.', isOn: plan.skills.includes('tiller'), flip: () => set({ skills: switchSkill(plan.skills, 'tiller') }) },
		{ name: 'Agriculturist', note: 'A Farming skill. Your crops grow 10% faster.', isOn: plan.skills.includes('agriculturist'), flip: () => set({ skills: switchSkill(plan.skills, 'agriculturist') }) },
	]);
	const on = $derived(facts.filter(({ isOn }) => isOn));
</script>

<Fold id="game-facts" title="About my game" isOpen={false}>
	{#snippet extra()}
		{#each on as { name } (name)}<span class="tag tag--need">{name}</span>{:else}<span class="soft small">Year 1, no skills yet</span>{/each}
	{/snippet}
	{#each facts as { name, note, isOn, flip } (name)}
		<label class="fact">
			<input class="fact__box" type="checkbox" checked={isOn} onchange={flip} />
			<span><strong>{name}</strong><br /><span class="soft small">{note}</span></span>
		</label>
	{/each}
</Fold>

<style>
	.fact {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		min-height: 3.5rem;
		padding: 0.5rem 0.9rem;
		line-height: 1.35;
		cursor: pointer;
	}

	.fact + .fact {
		border-top: 2px solid var(--line);
	}

	.fact__box {
		flex: none;
		width: 1.5rem;
		height: 1.5rem;
		margin: 0;
		accent-color: var(--check);
	}
</style>
