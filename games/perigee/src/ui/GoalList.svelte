<script lang="ts">
	import type { GoalView } from '../core/goals.ts';
	import Icon from './Icon.svelte';

	let { goals }: { goals: readonly GoalView[] } = $props();
	const count = (value: number) => value.toLocaleString('en');
</script>

<ul class="goals">
	{#each goals as goal (goal.id)}
		<li class={['goal', goal.isDone && 'goal--done']}>
			<span class="goal__text">{goal.text}</span>
			<span class="goal__reward"><Icon name={goal.isDone ? 'check' : 'shard'} />{goal.reward}</span>
			<span class="goal__bar"><span style:transform="scaleX({goal.now / goal.target})"></span></span>
			<span class="goal__count">{goal.isDone ? 'Done' : `${count(goal.now)} / ${count(goal.target)}`}</span>
		</li>
	{/each}
</ul>
