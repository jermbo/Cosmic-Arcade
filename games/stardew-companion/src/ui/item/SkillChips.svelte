<script lang="ts">
	import { switchSkill } from '../../core/skills.ts';
	import type { Skill } from '../../core/types.ts';
	import { store } from '../../state/save.svelte.ts';

	/** The skills of the open farm. Each price in the app uses them. */
	const plan = $derived(store.plan);
	const tap = (skill: Skill) => store.setPlan({ ...plan, ...switchSkill(plan, skill) });
</script>

<div class="skills" role="group" aria-label="My skills">
	<span class="skills__label">My skills</span>
	<button class="chip" type="button" aria-pressed={plan.hasTiller} onclick={() => tap('tiller')}>Tiller</button>
	<button class="chip" type="button" aria-pressed={plan.hasArtisan} onclick={() => tap('artisan')}>Artisan</button>
</div>

<style>
	.skills {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem;
	}

	.skills__label {
		font-weight: 600;
	}
</style>
