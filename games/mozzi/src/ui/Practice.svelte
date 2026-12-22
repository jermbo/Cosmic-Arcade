<script lang="ts">
	import { autofocus } from './focus.ts';
	import type { SaveData } from '../app/save.ts';
	import { formatTime } from '../app/save.ts';
	import type { Level } from '../core/types.ts';
	import { LEVELS } from '../core/types.ts';
	import Back from './Back.svelte';
	import { LEVEL_INFO } from './menus.ts';
	import Mini from './Mini.svelte';

	let { data, onPlay, onBack }: { data: SaveData; onPlay: (level: Level) => void; onBack: () => void } = $props();
</script>

<main class="screen" data-layer>
	<Back {onBack} title="Practice" />
	<p class="muted lead">Endless windows. Each level goes by the logic it needs, not just the number of clues.</p>
	<div class="list">
		{#each LEVELS as level, i (level)}
			{@const info = LEVEL_INFO[level]}
			{@const best = data.records[level][0]}
				<button class="puff row-card level" onclick={() => onPlay(level)} use:autofocus={i === 0} style:--i={String(i)}
				><span class="row-icon" aria-hidden="true"><Mini c={i} n={i} size={40} /></span><span class="row-text"><b>{info.name}</b><small>Needs: {info.needs}</small><span>{info.blurb}</span></span><span class="row-state">#{data.practice[level] + 1}{#if best}<small>best {formatTime(best.time)}</small>{/if}</span></button
			>
		{/each}
	</div>
</main>
