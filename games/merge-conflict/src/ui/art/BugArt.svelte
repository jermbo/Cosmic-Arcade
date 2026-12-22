<script lang="ts">
	import type { BugKindId } from '#catalog';

	/** `shadow` draws a hard shadow under the bug, as part of the drawing (a CSS filter would repaint with each step of the legs). */
	let { kind, hat = false, shadow = false }: { kind: BugKindId; hat?: boolean; shadow?: boolean } = $props();

	const LEGS = 'M-12 -4-24 -10M-14 5-27 6M-12 13-22 22M12 -4 24 -10M14 5 27 6M12 13 22 22';
	const FEELERS = 'M-7 -19Q-11 -29 -19 -27M7 -19Q11 -29 19 -27';
	/** How far the shadow falls, in units of the drawing: about 4 px on a bug of common size. */
	const SHADOW_DROP = 4.5;

	const fill = $derived(kind === 'gold' ? 'var(--bug-gold)' : kind === 'big' ? 'var(--bug-big)' : 'var(--bug-body)');
</script>

<svg class="bug-art" viewBox="-32 -32 64 64" aria-hidden="true">
	{#if shadow}
		<!-- The outline of the bug, dark and a little lower. -->
		<g class="bug-art__shadow" transform={`translate(0 ${SHADOW_DROP})`}>
			<g class="bug-art__legs"><path d={LEGS} /></g>
			<path class="bug-art__edge" d={FEELERS} />
			<ellipse class="bug-art__edge" cy="5" rx="17" ry="20" />
		</g>
	{/if}
	<g class="bug-art__legs">
		<path d={LEGS} />
	</g>
	<path class="bug-art__edge" d={FEELERS} fill="none" />
	<path d={FEELERS} fill="none" stroke="var(--bug-dark)" stroke-width="2.500" />
	<ellipse class="bug-art__edge" cy="5" rx="17" ry="20" />
	<ellipse cy="5" rx="17" ry="20" {fill} stroke="var(--bug-dark)" stroke-width="2.500" />
	<path d="M0 -4V24" stroke="var(--bug-dark)" stroke-width="2.500" />
	<circle cx="-8" cy="8" r="3" fill="var(--bug-dark)" />
	<circle cx="8" cy="15" r="3.500" fill="var(--bug-dark)" />
	<circle cx="8" cy="3" r="2" fill="var(--bug-dark)" />
	<g stroke="var(--bug-dark)" stroke-width="2">
		<circle cx="-7" cy="-11" r="7" fill="var(--bug-edge)" />
		<circle cx="7" cy="-11" r="7" fill="var(--bug-edge)" />
	</g>
	<circle cx="-6" cy="-12" r="3" fill="#1a0a14" />
	<circle cx="6" cy="-12" r="3" fill="#1a0a14" />
	{#if kind === 'big'}
		<path d="M-15 -20-3 -16M15 -20 3 -16" stroke="var(--bug-dark)" stroke-width="3.500" />
		<path d="M-6 -2-3 3 0 -2 3 3 6 -2" fill="var(--bug-edge)" stroke="var(--bug-dark)" stroke-width="1.500" />
	{/if}
	{#if kind === 'gold'}
		<path class="bug-art__shine" d="M20 -24l2 5 5 2-5 2-2 5-2-5-5-2 5-2ZM-24 14l1.500 4 4 1.500-4 1.500-1.500 4-1.500-4-4-1.500 4-1.500Z" fill="var(--bug-edge)" />
	{/if}
	{#if hat}
		<path d="M-8 -18H8L6 -30H-6ZM-13 -18H13" fill="#1a0a14" stroke="var(--bug-edge)" stroke-width="2" />
	{/if}
</svg>

<style>
	.bug-art {
		width: 100%;
		height: 100%;
		overflow: visible;
		stroke-linecap: round;
		stroke-linejoin: round;
	}

	/* A white rim under the body, so a bug shows on any wall. */
	.bug-art__edge {
		fill: var(--bug-edge);
		stroke: var(--bug-edge);
		stroke-width: 8;
	}

	.bug-art__legs {
		stroke: var(--bug-edge);
		stroke-width: 6;
		fill: none;
		animation: scuttle 0.26s steps(2) infinite;
	}

	.bug-art__shine {
		animation: scuttle 0.7s steps(2) infinite;
	}

	.bug-art__shadow {
		opacity: 0.35;
	}

	.bug-art__shadow .bug-art__legs,
	.bug-art__shadow .bug-art__edge {
		fill: #000000;
		stroke: #000000;
	}

	.bug-art__shadow .bug-art__legs {
		fill: none;
	}

	/* Battery saver: the legs and the sparkle keep still. The bug still crawls, so it is easy to find. */
	:global([data-battery-saver]) .bug-art__legs,
	:global([data-battery-saver]) .bug-art__shine {
		animation: none;
	}

	@keyframes scuttle {
		50% {
			transform: rotate(5deg);
		}
	}
</style>
