<script lang="ts">
	import { SKILLS, switchSkill } from '../../core/skills.ts';
	import type { Skill } from '../../core/types.ts';
	import { store } from '../../state/save.svelte.ts';

	/** The skills of the open farm that matter on this page. Each price in the app uses them. */
	let { skills }: { skills: Skill[] } = $props();

	const plan = $derived(store.plan);
	const tap = (skill: Skill) => store.setPlan({ ...plan, skills: switchSkill(plan.skills, skill) });
</script>

{#if skills.length > 0}
	<div class="skills" role="group" aria-label="My skills">
		<span class="skills__label">My skills</span>
		{#each skills as skill (skill)}
			<button class="chip" type="button" aria-pressed={plan.skills.includes(skill)} onclick={() => tap(skill)}>{SKILLS[skill].name}</button>
		{/each}
	</div>
{/if}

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
