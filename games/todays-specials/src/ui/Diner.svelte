<script lang="ts">
	// The traveling diner, in pencil, with its sign.
	let { sign }: { sign: string } = $props();
	const text = $derived(sign.trim() || "Today's Specials");
</script>

<svg class="diner" viewBox="0 0 320 250" role="img" aria-label="A drawing of your traveling diner, {text}">
	<g class="stars">
		<path d="M34 44v18M25 53h18M282 28v14M275 35h14M296 96v10M291 101h10M62 14v8M58 18h8" />
		<circle cx="292" cy="152" r="10" />
		<path d="M274 160q20 3 37-15" />
	</g>
	<g class="float">
		<path class="smoke" d="M270 72q-12-12 0-24t2-22M290 82q-10-10 0-20" />
		<path class="fill-lamp" d="M62 104q8-34 40-39 58-9 116 0 32 5 40 39Z" />
		<path class="fill-cream" d="M68 128l-2 82q94 9 188-1l-3-81Z" />
		{#each Array.from({ length: 7 }, (_, i) => i) as i (i)}
			<path class={i % 2 ? 'fill-cream' : 'fill-red'} d="M{56 + i * 30} 102h30v22q-15 17-30 0Z" />
		{/each}
		<path class="fill-lamp" d="M86 148h64v37H86Z" />
		<path d="M118 148v37M86 167h64" />
		<path class="fill-red" d="M178 209v-57q19-8 40 0v57" />
		<circle cx="209" cy="181" r="3" />
		<path class="fill-cream sign" d="M70 68l-2-28q92-8 184 0l-2 28q-90-6-180 0Z" />
		<text x="160" y="59" text-anchor="middle" textLength={text.length > 16 ? 166 : undefined} lengthAdjust="spacingAndGlyphs">{text}</text>
	</g>
	<path class="speed" d="M14 152h30M6 176h40M18 200h24M40 232q60-8 116-2M180 236q50-8 106-4" />
</svg>
