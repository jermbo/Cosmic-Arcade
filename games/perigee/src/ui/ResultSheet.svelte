<!-- The end of a run. -->
<script lang="ts">
	import type { Result } from '../app/save.ts';
	import { WORLDS } from '../core/worlds.ts';
	import GoalList from './GoalList.svelte';
	import Icon from './Icon.svelte';
	import Sheet from './Sheet.svelte';

	let { result, onAgain, onLocker, onHome }: { result: Result; onAgain: () => void; onLocker: () => void; onHome: () => void } = $props();
	const { stats } = $derived(result);
	const count = (value: number) => Math.floor(value).toLocaleString('en');
</script>

<Sheet title={WORLDS[result.world].endings[result.reason]}>
	<div class="result">
		<strong class="result__score">{count(stats.score)}</strong>
		<span class="result__best">{result.isBest ? 'Your best run yet' : `Best ${count(result.best)}`}</span>
	</div>
	<dl class="facts">
		<div><dt>Distance</dt><dd>{count(stats.distance)} m</dd></div>
		<div><dt>Close calls</dt><dd>{stats.closeCalls}</dd></div>
		<div><dt>Shards</dt><dd><Icon name="shard" />{stats.shards}{#if result.reward}<span class="facts__extra">+{result.reward} for goals</span>{/if}</dd></div>
	</dl>
	<GoalList goals={result.goals} />
	<button type="button" class="button button--main" onclick={onAgain}>Run again</button>
	<div class="button-row">
		<button type="button" class="button" onclick={onLocker}>Locker</button>
		<button type="button" class="button" onclick={onHome}>Menu</button>
	</div>
</Sheet>
