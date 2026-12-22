<script lang="ts">
	import type { SaveData } from '../app/save.ts';
	import { formatTime } from '../app/save.ts';
	import { LEVEL_NAME } from '../app/shop.ts';
	import type { Level } from '../core/types.ts';
	import { LEVEL_SHAPE, LEVELS } from '../core/types.ts';
	import { LEVEL_BLURB, sizeText } from './menus.ts';
	import Page from './Page.svelte';

	let { data, onPlay, onBack }: { data: SaveData; onPlay: (l: Level) => void; onBack: () => void } = $props();
</script>

<Page title="Practice" {onBack}>
	<p class="lead">As many puzzles as you like. Pick a size.</p>
	<ol class="list">
		{#each LEVELS as l (l)}
			{@const n = data.practice[l]}
			{@const best = data.records[l][0]}
			{@const going = data.games[`practice-${l}-${n}`]}
			<li>
				<button type="button" class="row-btn level" onclick={() => onPlay(l)}>
					<span class="row-size" aria-hidden="true" style={`--n: ${LEVEL_SHAPE[l].size}`}>
						{sizeText(l)}
					</span>
					<span class="row-mid">
						<b>{LEVEL_NAME[l]}</b>
						<span>{LEVEL_BLURB[l]}</span>
					</span>
					<span class="row-end">
						<span>{going ? 'Continue' : `#${n + 1}`}</span>
						{#if best}<small>Best {formatTime(best.time)}</small>{/if}
					</span>
				</button>
			</li>
		{/each}
	</ol>
</Page>
