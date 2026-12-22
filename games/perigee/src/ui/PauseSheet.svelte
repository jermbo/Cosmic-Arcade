<script lang="ts">
	import type { GoalView } from '../core/goals.ts';
	import GoalList from './GoalList.svelte';
	import Sheet from './Sheet.svelte';

	interface Props {
		goals: readonly GoalView[];
		onResume: () => void;
		onRestart: () => void;
		onSettings: () => void;
		onLeave: () => void;
	}
	let { goals, onResume, onRestart, onSettings, onLeave }: Props = $props();
</script>

<Sheet title="Paused">
	<button type="button" class="button button--main" onclick={onResume}>Keep going</button>
	<div class="button-row">
		<button type="button" class="button" onclick={onRestart}>Restart</button>
		<button type="button" class="button" onclick={onSettings}>Settings</button>
		<button type="button" class="button" onclick={onLeave}>Leave</button>
	</div>
	<GoalList {goals} />
</Sheet>
