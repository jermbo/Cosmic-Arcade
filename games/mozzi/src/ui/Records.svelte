<script lang="ts">
	import type { SaveData } from '../app/save.ts';
	import { formatTime, liveStreak } from '../app/save.ts';
	import { LEVELS } from '../core/types.ts';
	import Back from './Back.svelte';
	import { LEVEL_INFO, dayLabel } from './menus.ts';

	let { data, today, onBack }: { data: SaveData; today: string; onBack: () => void } = $props();

	const all = $derived(Object.values(data.finished));
</script>

<main class="screen" data-layer>
	<Back {onBack} title="Records" />
	<div class="stat-row">
		<div class="card stat"><b>{all.length}</b><span>windows mended</span></div>
		<div class="card stat"><b>{all.filter((f) => f.hints === 0).length}</b><span>with no hints</span></div>
		<div class="card stat"><b>{liveStreak(data, today)}</b><span>day streak · best {data.streak.best}</span></div>
	</div>
	<div class="record-lists">
		{#each LEVELS as level (level)}
			<section class="card record-list">
				<h3>{LEVEL_INFO[level].name}</h3>
				{#if data.records[level].length}
					<ol>
						{#each data.records[level] as r}
							<li><b>{formatTime(r.time)}</b><span>{r.hints === 0 ? 'no hints' : `${r.hints} hint${r.hints > 1 ? 's' : ''}${r.shown ? ` (${r.shown} shown)` : ''}`}</span><small>{dayLabel(r.on)}</small></li>
						{/each}
					</ol>
				{:else}
					<p class="muted">No windows yet.</p>
				{/if}
			</section>
		{/each}
	</div>
</main>
