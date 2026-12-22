<script lang="ts">
	import { autofocus } from './focus.ts';
	import type { SaveData } from '../app/save.ts';
	import { formatTime } from '../app/save.ts';
	import { levelOfDay, weekOf } from '../core/daily.ts';
	import Back from './Back.svelte';
	import { LEVEL_INFO, dayLabel } from './menus.ts';
	import Mini from './Mini.svelte';

	let { data, today, onPlay, onBack }: { data: SaveData; today: string; onPlay: (day: string) => void; onBack: () => void } = $props();

	const days = $derived(weekOf(today));
</script>

<main class="screen" data-layer>
	<Back {onBack} title="This week" />
	<p class="muted lead">A new window every day. Monday is gentle; the weekend is tough. Only today’s window counts for the streak.</p>
	<div class="list">
		{#each days as day, i (day)}
			{@const id = `daily-${day}`}
			{@const done = data.finished[id]}
			{@const going = data.games[id]}
			{@const future = day > today}
				<button
				class="puff row-card{day === today ? ' today' : ''}{done ? ' done' : ''}"
				disabled={future}
				use:autofocus={day === today}
				onclick={() => onPlay(day)}
				style:--i={String(i)}
				><span class="row-icon" aria-hidden="true">{#if done}<Mini c={i % 4} size={34} />{:else}<span class="ring{going ? ' going' : ''}"></span>{/if}</span><span class="row-text"><b>{dayLabel(day)}</b><small>{LEVEL_INFO[levelOfDay(day)].name}</small></span><span class="row-state">{future ? 'Soon' : done ? `${formatTime(done.time)}${done.hints ? ` · ${done.hints} hint${done.hints > 1 ? 's' : ''}` : ''}` : going ? 'Keep going' : day === today ? 'Today' : 'Open'}</span></button
			>
		{/each}
	</div>
</main>
