<!-- The rival: a round captain in a cap. Each level wears its own color. -->
<script lang="ts">
	import type { Level } from '../core/game.ts';
	import type { Mood } from './bits.ts';

	let { level, mood = 'idle', size = 44 }: { level: Level; mood?: Mood; size?: number } = $props();

	const sleepyEyes = $derived(level === 'easy' && mood !== 'happy');
</script>

<svg viewBox="0 0 52 50" width={size} height={(size * 50) / 52} aria-hidden="true" class={`rival-face lv-${level} mood-${mood}`}>
	<ellipse cx="26" cy="47" rx="16" ry="2.4" class="rf-shadow" />
	<path d="M 26 12 C 38.5 12 46 19 46 29.5 C 46 39 38 45 26 45 C 14 45 6 39 6 29.5 C 6 19 13.5 12 26 12 Z" class="rf-body" />
	<ellipse cx="13.5" cy="34" rx="3.6" ry="2.2" class="rf-cheek" />
	<ellipse cx="38.5" cy="34" rx="3.6" ry="2.2" class="rf-cheek" />
	{#if sleepyEyes || mood === 'happy'}
		<path d="M 15 28 Q 18.5 31 22 28" class="rf-line" />
		<path d="M 30 28 Q 33.5 31 37 28" class="rf-line" />
	{:else}
		<ellipse cx="18.5" cy="28" rx="2.6" ry={level === 'hard' ? 2.5 : 3.1} class="rf-eye" />
		<ellipse cx="33.5" cy="28" rx="2.6" ry={level === 'hard' ? 2.5 : 3.1} class="rf-eye" />
		<circle cx="19.4" cy="27" r="0.9" class="rf-glint" />
		<circle cx="34.4" cy="27" r="0.9" class="rf-glint" />
	{/if}
	{#if level === 'hard'}
		<path d="M 14.5 22.5 L 21.5 24" class="rf-line" />
		<path d="M 37.5 22.5 L 30.5 24" class="rf-line" />
	{/if}
	{#if mood === 'sad'}
		<path d="M 22 38 Q 26 35 30 38" class="rf-line" />
	{:else if mood === 'think'}
		<circle cx="26" cy="37" r="1.8" class="rf-eye" />
	{:else if level === 'hard'}
		<path d="M 22 36 Q 27 39 31 35" class="rf-line" />
	{:else}
		<path d="M 22 35.5 Q 26 39.5 30 35.5" class="rf-line" />
	{/if}
	<!-- The cap: a crown, a band and a short peak. -->
	<path d="M 11 17 C 11 7 19 3.5 26 3.5 C 33 3.5 41 7 41 17 Z" class="rf-cap" />
	<path d="M 10 17 L 42 17 C 42 19.5 40 20.5 38 20.5 L 14 20.5 C 12 20.5 10 19.5 10 17 Z" class="rf-band" />
	<path d="M 15 20.5 C 19 23.5 33 23.5 37 20.5" class="rf-peak" />
	<circle cx="26" cy="11" r="2.8" class="rf-badge" />
	{#if level === 'easy' && mood !== 'happy'}
		<text x="43" y="12" class="rf-z">z</text>
	{/if}
</svg>
