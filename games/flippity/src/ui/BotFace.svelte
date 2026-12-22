<!-- Each bot is a pebble with a face. -->
<script module lang="ts">
	export type Mood = 'idle' | 'think' | 'happy' | 'sad';
</script>

<script lang="ts">
	import type { BotId } from '../core/bot.ts';

	let { bot, mood = 'idle', size = 44 }: { bot: BotId; mood?: Mood; size?: number } = $props();
</script>

<svg viewBox="0 0 52 48" width={size} height={(size * 48) / 52} aria-hidden="true" class={`bot-face bot-${bot} mood-${mood}`}>
	<ellipse cx="26" cy="44" rx="17" ry="2.6" class="bf-shadow" />
	<path d="M 26 6 C 39 6 47 14 47 25.5 C 47 36 38.5 42 26 42 C 13.5 42 5 36 5 25.5 C 5 14 13 6 26 6 Z" class="bf-body" />
	<path d="M 13 15.5 C 15.5 12 19 10.5 23 10.5" class="bf-shine" />
	<ellipse cx="13.5" cy="31" rx="3.6" ry="2.2" class="bf-cheek" />
	<ellipse cx="38.5" cy="31" rx="3.6" ry="2.2" class="bf-cheek" />
	{#if bot === 'sleepy' || mood === 'happy'}
		<path d="M 15 25 Q 18.5 28 22 25" class="bf-line" />
		<path d="M 30 25 Q 33.5 28 37 25" class="bf-line" />
	{:else}
		<ellipse cx="18.5" cy="25" rx="2.6" ry={bot === 'sharp' ? 2.6 : 3.1} class="bf-eye" />
		<ellipse cx="33.5" cy="25" rx="2.6" ry={bot === 'sharp' ? 2.6 : 3.1} class="bf-eye" />
		<circle cx="19.4" cy="24" r="0.9" class="bf-glint" />
		<circle cx="34.4" cy="24" r="0.9" class="bf-glint" />
	{/if}
	{#if bot === 'sharp'}
		<path d="M 14.5 19.5 L 21.5 21" class="bf-line" />
		<path d="M 37.5 19.5 L 30.5 21" class="bf-line" />
	{/if}
	{#if mood === 'sad'}
		<path d="M 22 35.5 Q 26 32.5 30 35.5" class="bf-line" />
	{:else if bot === 'sharp'}
		<path d="M 22 33 Q 27 36 31 32" class="bf-line" />
	{:else if mood === 'think'}
		<circle cx="26" cy="34" r="1.8" class="bf-eye" />
	{:else}
		<path d="M 22 32.5 Q 26 36.5 30 32.5" class="bf-line" />
	{/if}
	{#if bot === 'sleepy' && mood !== 'happy'}<text x="41" y="12" class="bf-z">z</text>{/if}
</svg>
