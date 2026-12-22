<!-- A small picture of a thing in the locker. -->
<script lang="ts">
	import type { Board, Relic, Suit } from '../core/gear.ts';

	let { gear }: { gear: Suit | Board | Relic } = $props();
</script>

<svg class="swatch" viewBox="0 0 48 48" aria-hidden="true">
	{#if 'suit' in gear}
		<path d="M10 45C10 32 15 27 24 27S38 32 38 45Z" fill={gear.suit} />
		<path d="M15 45V34C19 29 29 29 33 34V45Z" fill={gear.plate} />
		<circle cx="24" cy="16" r="12" fill={gear.plate} />
		<path d="M14 15C15 8 33 8 34 15 34 22 14 22 14 15Z" fill={gear.visor} />
		<path d="M14 27H34V32H14Z" fill={gear.scarf} />
		<path d="M23 34H25V45H23Z" fill={gear.trim} />
	{:else if 'deck' in gear}
		<g transform="rotate(38 24 24)">
			<ellipse cx="24" cy="24" rx="9.5" ry="22" fill={gear.glow} />
			<ellipse cx="24" cy="24" rx="7" ry="19.5" fill={gear.deck} />
		</g>
	{:else}
		{#if gear.shape === 'gem'}<path d="M24 6 39 16V32L24 42 9 32V16Z" fill={gear.glow} />
		{:else if gear.shape === 'cube'}<path d="M24 7 41 24 24 41 7 24Z" fill={gear.glow} />
		{:else if gear.shape === 'ring'}<circle cx="24" cy="24" r="13" fill="none" stroke={gear.glow} stroke-width="7" />
		{:else}<path d="M24 4 29 19 44 24 29 29 24 44 19 29 4 24 19 19Z" fill={gear.glow} />{/if}
	{/if}
</svg>
