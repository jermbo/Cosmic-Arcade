<!-- The sleepy moon. It fills with light, and wakes when it is full. -->
<script lang="ts">
	import { Tween } from 'svelte/motion';
	import { cubicOut } from 'svelte/easing';
	import { moonPhasePath } from './shapes.ts';

	let { lit, awake = false, calm = false }: { lit: number; awake?: boolean; calm?: boolean } = $props();

	const RADIUS = 44;
	const shown = Tween.of(() => Math.max(0.02, Math.min(1, lit)), { duration: () => (calm ? 0 : 600), easing: cubicOut });
</script>

<svg class="moon" class:awake viewBox="-54 -54 108 108" role="img" aria-label="The moon is {Math.round(lit * 100)}% full">
	<circle class="moon-halo" r="52" />
	<circle class="moon-dark" r={RADIUS} />
	<path class="moon-lit" d={moonPhasePath(shown.current, RADIUS)} />
	<g class="moon-craters">
		<circle cx="24" cy="-22" r="6" />
		<circle cx="-27" cy="-18" r="4.5" />
		<circle cx="10" cy="30" r="5" />
	</g>
	<circle class="moon-rim" r={RADIUS} />
	{#if awake}
		<circle class="moon-eye" cx="-14" cy="0" r="4.6" />
		<circle class="moon-eye" cx="14" cy="0" r="4.6" />
		<path class="moon-smile open" d="M -8 11 Q 0 22 8 11 Z" />
	{:else}
		<path class="moon-line" d="M -21 0 Q -14 7 -7 0 M 7 0 Q 14 7 21 0" />
		<path class="moon-line" d="M -5 13 Q 0 17 5 13" />
	{/if}
	<circle class="moon-cheek" cx="-23" cy="11" r="5" />
	<circle class="moon-cheek" cx="23" cy="11" r="5" />
</svg>
