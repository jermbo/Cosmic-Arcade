<script lang="ts" module>
	const HEADING = { special: "Today's special", name: 'For the crew', warning: 'Warning', code: '???' };
</script>

<script lang="ts">
	// The chalkboard writes itself. Nobody knows who holds the chalk.
	import type { ChalkEntry } from '../core/chalk.ts';
	import { isScrambled, scramble } from '../core/chalk.ts';
	import { CODE_WAIT } from '../data/chalk.ts';
	import { shortDate } from './app.svelte.ts';

	let { entries, sessions }: { entries: ChalkEntry[]; sessions: number } = $props();
</script>

<ol class="board">
	{#each entries as entry (entry.n)}
		{@const hidden = isScrambled(entry, sessions)}
		{@const wait = entry.n + CODE_WAIT - sessions}
		<li class="chalk {entry.kind}">
			<h3>{HEADING[entry.kind]} <small>{shortDate(entry.date)}</small></h3>
			<p lang={hidden ? 'zxx' : undefined}>{hidden ? scramble(entry.text) : entry.text}</p>
			{#if hidden}
				<small>The letters will not hold still. Come back after {wait} more {wait === 1 ? 'session' : 'sessions'}.</small>
			{/if}
		</li>
	{/each}
</ol>
