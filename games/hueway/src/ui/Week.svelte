<script lang="ts">
	import type { SaveData } from '../app/save.ts';
	import { formatTime } from '../app/save.ts';
	import { LEVEL_NAME } from '../app/shop.ts';
	import { levelOfDay, weekOf } from '../core/daily.ts';
	import Icon from './Icon.svelte';
	import { dayLabel, sizeText } from './menus.ts';
	import Page from './Page.svelte';

	let { data, today, onPlay, onBack }: { data: SaveData; today: string; onPlay: (day: string) => void; onBack: () => void } = $props();

	const days = $derived(weekOf(today));
</script>

<Page title="This week" {onBack}>
	<p class="lead">Monday starts small. Each day grows, up to the big Sunday board. Play today’s puzzle or today’s clock to keep your streak.</p>
	<ol class="list">
		{#each days as day (day)}
			{@const level = levelOfDay(day)}
			{@const done = data.finished[`daily-${day}`]}
			{@const going = data.games[`daily-${day}`]}
			{@const future = day > today}
			{@const clock = data.endless.clockDays[day]}
			<li>
				<button type="button" class={`row-btn${done ? ' done' : ''}${day === today ? ' now' : ''}`} disabled={future} onclick={() => onPlay(day)}>
					<span class="row-day">
						<b>{day === today ? 'Today' : dayLabel(day).split(' ')[0]}</b>
						<span>{dayLabel(day).split(' ').slice(1).join(' ')}</span>
					</span>
					<span class="row-mid">
						<b>{LEVEL_NAME[level]}</b>
						<span>{sizeText(level)}</span>
					</span>
					<span class="row-end">
						<span>{#if future}<Icon name="lock" size={18} />{:else if done}<Icon name="check" size={18} /> {formatTime(done.time)}{:else}{going ? 'Continue' : 'Play'}{/if}</span>
						{#if clock !== undefined}
							<small class="row-clock" aria-label={`Clock: ${clock} boards`}>
								<Icon name="clock" size={14} /> {clock}
							</small>
						{/if}
					</span>
				</button>
			</li>
		{/each}
	</ol>
</Page>
