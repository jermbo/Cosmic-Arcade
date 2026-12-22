<script lang="ts">
	/** The room of each computer: walls, windows, floor and the things that stand about. */
	let { era, top, height }: { era: number; top: number; height: number } = $props();

	// Wall things hang a set distance above the floor, so a tall room gets more wall above them.
	const sill = $derived(top - 16);
	const windowHeight = $derived(Math.min(64, top - 30));
	const planks = [16, 38, 66, 102, 146, 198, 258, 326];
</script>

<g class="backdrop">
	<rect x="-800" y="-900" width="2000" height={900 + top} fill="var(--art-wall)" stroke="none" />
	<rect x="-800" y={top - 12} width="2000" height="12" fill="var(--art-wall-2)" stroke="none" />
	<rect x="-800" y={top} width="2000" height={height - top + 700} fill="var(--art-floor)" stroke="none" />
	{#each planks.filter((p) => p < height - top + 40) as plank (plank)}
		<path d={`M-800 ${top + plank}H1200`} stroke="var(--art-floor-2)" stroke-width="2.500" />
	{/each}
	<path d={`M-800 ${top}H1200`} />

	{#if era === 0}
		<!-- A garage door, a bare bulb and boxes. -->
		<g transform={`translate(14 ${sill - windowHeight})`}>
			<rect width="92" height={windowHeight + 4} fill="var(--art-wall-2)" />
			{#each [0.2, 0.4, 0.6, 0.8] as line (line)}
				<path d={`M0 ${(windowHeight + 4) * line}H92`} />
			{/each}
			<rect x="38" y={windowHeight - 10} width="16" height="4" fill="var(--art-metal)" />
		</g>
		<path d={`M322 -900V${sill - windowHeight + 8}`} />
		<circle class="backdrop__glow" cx="322" cy={sill - windowHeight + 18} r="20" fill="var(--art-screen)" stroke="none" opacity="0.18" />
		<circle cx="322" cy={sill - windowHeight + 16} r="8" fill="var(--art-light)" />
		<g transform={`translate(340 ${top - 28})`} fill="var(--art-wood)">
			<rect width="34" height="28" />
			<rect x="6" y="-22" width="28" height="22" />
			<path d="M17 0V8M20 -22V-15" />
		</g>
	{:else if era === 1}
		<!-- A room over a noodle bar. -->
		<g transform={`translate(22 ${sill - windowHeight})`}>
			<rect width="78" height={windowHeight} rx="3" fill="var(--art-sky)" />
			<path d={`M18 ${windowHeight * 0.45}h42c0 ${windowHeight * 0.4} -42 ${windowHeight * 0.4} -42 0Z`} fill="var(--art-pop)" />
			<path class="backdrop__steam" d={`M30 ${windowHeight * 0.35}q-6 -8 0 -15M46 ${windowHeight * 0.35}q-6 -8 0 -15`} fill="none" stroke="var(--art-light)" stroke-width="3" />
			<path d={`M39 0V${windowHeight}`} />
		</g>
		<g transform={`translate(304 ${sill - windowHeight + 4})`}>
			<rect width="62" height={windowHeight - 10} fill="var(--art-light)" />
			<path d="M10 30 24 14l8 10 10-14 10 20Z" fill="var(--art-city)" />
			<circle cx="14" cy="11" r="5" fill="var(--art-pop)" />
		</g>
		<g transform={`translate(364 ${top})`}>
			<path d="M-9 0h18l-3-18h-12Z" fill="var(--art-pop)" />
			<path d="M0 -18C-18 -26 -12 -46 -4 -40C-6 -58 16 -54 8 -38C22 -40 16 -22 0 -18Z" fill="var(--art-leaf)" />
		</g>
	{:else}
		<!-- From the third computer on, the windows show the world outside. -->
		{#each [16, 296] as left (left)}
			<g transform={`translate(${left} ${sill - windowHeight - (era >= 3 ? 8 : 0)})`}>
				<rect width="88" height={windowHeight + (era >= 3 ? 8 : 0)} rx={era >= 4 ? 8 : 3} fill="var(--art-sky)" />
				{#if era === 4}
					<path d={`M0 ${windowHeight - 8}q22 -30 46 -12t42 -10V${windowHeight + 8}H0Z`} fill="var(--art-city)" />
					<circle cx="20" cy="14" r="7" fill="var(--art-pop)" />
					<path d={`M60 ${windowHeight - 10}v-14M60 ${windowHeight - 30}a9 9 0 1 0 .1 0`} fill="var(--art-leaf)" />
				{:else}
					<path
						d={`M0 ${windowHeight}V${windowHeight * 0.55}H14V${windowHeight * 0.3}H28V${windowHeight * 0.62}H42V${windowHeight * 0.18}H56V${windowHeight * 0.5}H70V${windowHeight * 0.38}H88V${windowHeight + (era >= 3 ? 8 : 0)}H0Z`}
						fill="var(--art-city)"
					/>
					<path d={`M18 ${windowHeight * 0.42}h5M46 ${windowHeight * 0.3}h5M46 ${windowHeight * 0.45}h5M74 ${windowHeight * 0.52}h5`} stroke="var(--art-screen)" stroke-width="3" />
				{/if}
				<path d={`M44 0V${windowHeight + (era >= 3 ? 8 : 0)}`} />
				<path class="backdrop__cloud" d="M8 16q3-8 11-5 5-7 12 1 8-1 7 6H8Z" fill="var(--art-light)" stroke="none" opacity="0.9" />
			</g>
		{/each}
		<g transform={`translate(386 ${top})`}>
			<path d="M-9 0h18l-3-18h-12Z" fill="var(--art-metal)" />
			<path d="M0 -18C-20 -30 -14 -52 -3 -42C-4 -66 18 -56 9 -40C24 -44 18 -22 0 -18Z" fill="var(--art-leaf)" />
		</g>
		{#if era === 2}
			<g transform={`translate(8 ${top})`}>
				<rect x="-9" y="-30" width="18" height="30" fill="var(--art-light)" />
				<path d="M-8 -30v-14q8-8 16 0v14Z" fill="var(--art-sky)" />
			</g>
		{:else if era >= 3}
			<!-- A bean bag. -->
			<g transform={`translate(18 ${top + 6})`}>
				<path d="M-26 8C-28 -4 -16 -12 -10 -20C-4 -28 12 -22 10 -12C24 -8 28 2 22 9C8 14 -14 14 -26 8Z" fill="var(--art-pop)" />
				<path d="M-10 -12C-4 -6 4 -6 10 -12M-16 6C-6 9 8 9 16 5" fill="none" />
			</g>
		{/if}
	{/if}
</g>

<style>
	.backdrop {
		stroke: var(--art-line);
		stroke-width: 1.5;
		stroke-linejoin: round;
		stroke-linecap: round;
	}

	.backdrop__glow {
		animation: glow 3.2s ease-in-out infinite;
	}

	.backdrop__steam {
		animation: steam 2.4s ease-in-out infinite;
	}

	.backdrop__cloud {
		animation: drift 14s ease-in-out infinite alternate;
	}

	/* Battery saver: the bulb, the noodle steam and the clouds keep still. */
	:global([data-battery-saver]) :is(.backdrop__glow, .backdrop__steam, .backdrop__cloud) {
		animation: none;
	}

	@keyframes glow {
		50% {
			opacity: 0.3;
		}
	}

	@keyframes steam {
		50% {
			translate: 0 -4px;
			opacity: 0.4;
		}
	}

	@keyframes drift {
		to {
			translate: 44px 3px;
		}
	}
</style>
