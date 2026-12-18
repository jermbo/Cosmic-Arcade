<script lang="ts">
	import { CAST } from '#catalog';
	import Head from '../art/Head.svelte';

	/** You, at the front, with your own computer. The computer on the desk gets newer too. */
	let { era, taps, party = false }: { era: number; taps: number; party?: boolean } = $props();

	const boss = CAST.boss;
</script>

<g class="founder">
	<ellipse cy="1" rx="40" ry="5.500" fill="var(--art-shadow)" stroke="none" />
	<path d="M-16 -34V-6H16V-34" fill="var(--art-wall-2)" />
	{#key taps}
		<g class="founder__body">
			<path d="M-15 -10C-16 -40 16 -40 15 -10Z" fill="var(--shirt-lead)" />
			<g transform="translate(0 -42)"><Head person={boss} {party} /></g>
		</g>
	{/key}
	<path d="M-33 -12V0M33 -12V0" stroke-width="3.500" />
	<rect x="-38" y="-17" width="76" height="7" rx="2" fill="var(--art-wood)" />
	{#if era <= 1}
		<!-- A deep old screen, seen from behind. -->
		<path d="M-15 -17V-31L-10 -35H10L15 -31V-17Z" fill="var(--art-metal)" />
		<path d="M-8 -30H8M-8 -26H8M-8 -22H8" />
	{:else if era <= 3}
		<path d="M-3 -17v-5h6v5Z" fill="var(--art-metal)" />
		<rect x="-17" y="-33" width="34" height="13" rx={era === 3 ? 6 : 2} fill="var(--art-metal)" />
		<circle cy="-26.500" r="2.600" fill="var(--art-screen)" />
	{:else}
		<path d="M-14 -17-11 -30H11L14 -17Z" fill="var(--art-metal)" />
		<circle cy="-24" r="2.200" fill="var(--art-screen)" />
	{/if}
	<rect x="22" y="-24" width="8" height="8" rx="1.500" fill="var(--art-pop)" />
	<path d="M30 -22q5 1 0 4" fill="none" />
	<path class="founder__steam" d="M25 -27q-3-4 0-8" fill="none" stroke="var(--art-light)" />
	{#key taps}
		<g class="founder__hands">
			<circle cx="-24" cy="-18" r="3.600" fill={`var(--skin-${boss.skin})`} />
		</g>
	{/key}
</g>

<style>
	.founder {
		stroke: var(--art-line);
		stroke-width: 1.5;
		stroke-linecap: round;
		stroke-linejoin: round;
	}

	.founder__body {
		animation: hop 0.18s ease-out;
	}

	.founder__hands {
		animation: slap 0.16s ease-out;
	}

	.founder__steam {
		animation: steam 2s ease-in-out infinite;
	}

	/* Battery saver: the mug stops steaming. */
	:global([data-battery-saver]) .founder__steam {
		animation: none;
	}

	@keyframes hop {
		40% {
			translate: 0 -3px;
		}
	}

	@keyframes slap {
		50% {
			translate: 0 -7px;
		}
	}

	@keyframes steam {
		50% {
			translate: 0 -3px;
			opacity: 0.2;
		}
	}
</style>
