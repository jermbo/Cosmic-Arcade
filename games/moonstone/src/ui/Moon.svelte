<!-- The moon: one big moonstone, set in a cut ring. It fills with light as stones are cleared. -->
<script lang="ts">
	import { cubicOut } from 'svelte/easing';
	import { Tween } from 'svelte/motion';
	import { facetPaint, MOON_SETTING } from './cuts.ts';
	import { moonPhasePath } from './shapes.ts';

	let { lit, glowing = false, calm = false }: { lit: number; glowing?: boolean; calm?: boolean } = $props();

	const RADIUS = 40;
	const SEAS =
		'M -22 -24 C -10 -34 6 -28 4 -16 C 2 -6 -14 -2 -24 -8 C -30 -12 -30 -18 -22 -24 Z M 12 -22 C 20 -28 30 -20 27 -11 C 24 -4 12 -6 10 -13 C 9 -17 9 -20 12 -22 Z M -32 4 C -22 -2 -10 4 -13 15 C -16 26 -30 22 -34 14 C -36 10 -36 6 -32 4 Z M 8 2 C 18 -2 27 5 23 13 C 18 20 6 17 4 10 C 3 6 4 4 8 2 Z';
	const CRATERS = [
		{ x: -6, y: 28, size: 5 },
		{ x: 15, y: 26, size: 3.4 },
		{ x: 30, y: 10, size: 2.6 },
		{ x: 8, y: -34, size: 2.4 },
	];

	const id = $props.id();
	const shown = Tween.of(() => Math.max(0, Math.min(1, lit)), { duration: () => (calm ? 0 : 600), easing: cubicOut });
	/** The shadow is the same shape as the light, seen in a mirror. */
	const shadow = $derived(moonPhasePath(1 - shown.current, RADIUS + 3));
</script>

<svg class="moon" class:glowing viewBox="-58 -58 116 116" role="img" aria-label="The moon is {Math.round(lit * 100)}% full">
	<defs>
		<radialGradient id="{id}-stone" cx="0.4" cy="0.34" r="0.76">
			<stop offset="0" stop-color="#ffffff" />
			<stop offset="0.5" stop-color="#eceaf0" />
			<stop offset="0.82" stop-color="#b9c1da" />
			<stop offset="1" stop-color="#8d99c0" />
		</radialGradient>
		<radialGradient id="{id}-glow">
			<stop offset="0.66" stop-color="#dfe9ff" stop-opacity="0.75" />
			<stop offset="1" stop-color="#dfe9ff" stop-opacity="0" />
		</radialGradient>
		<filter id="{id}-soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="1.6" /></filter>
		<clipPath id="{id}-edge"><circle r={RADIUS} /></clipPath>
	</defs>
	<circle class="moon-glow" r="66" fill="url(#{id}-glow)" />
	<path class="moon-setting-under" d={MOON_SETTING.outline} transform="translate(0 3)" />
	<path class="moon-setting" d={MOON_SETTING.outline} />
	{#each MOON_SETTING.facets as facet (facet.path)}
		{@const paint = facetPaint(facet)}
		<path d={facet.path} fill={paint.fill} fill-opacity={paint.opacity} />
	{/each}
	<circle class="moon-setting-inner" r={RADIUS + 3} />
	<circle r={RADIUS} fill="url(#{id}-stone)" />
	<g clip-path="url(#{id}-edge)">
		<ellipse cx="12" cy="14" rx="36" ry="20" transform="rotate(-32 12 14)" fill="url(#sheen)" opacity="0.75" />
		<path class="moon-seas" d={SEAS} />
		{#each CRATERS as { x, y, size } (x)}
			<circle class="moon-crater" cx={x} cy={y} r={size} />
			<path class="moon-lip" d="M {x - size} {y} A {size} {size} 0 0 0 {x + size} {y}" />
		{/each}
		{#if shown.current < 0.99}
			<path class="moon-shadow" d={shadow} transform="scale(-1 1)" filter="url(#{id}-soft)" />
		{/if}
	</g>
	<circle class="moon-rim" r={RADIUS} />
</svg>
