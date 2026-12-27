<script lang="ts">
	import PixelIcon from '../parts/PixelIcon.svelte';
	import { TAB_LOOK } from './tabs.ts';
	import type { SeasonTab } from './tabs.ts';

	let { tabs, open, onpick }: { tabs: SeasonTab[]; open: SeasonTab; onpick: (tab: SeasonTab) => void } = $props();

	const STEPS: Record<string, number> = { ArrowRight: 1, ArrowLeft: -1, Home: -Infinity, End: Infinity };

	/** Only the open tab is a stop for the Tab key. The arrow keys go to the others. */
	function step(event: KeyboardEvent & { currentTarget: HTMLElement }) {
		const way = STEPS[event.key];
		if (!way) return;
		event.preventDefault();
		const next = Math.min(Math.max(tabs.indexOf(open) + way, 0), tabs.length - 1);
		onpick(tabs[next]);
		event.currentTarget.querySelectorAll<HTMLElement>('[role="tab"]')[next].focus();
	}
</script>

<div class="season-tabs" data-sound="none" role="tablist" aria-label="About this season" tabindex="-1" onkeydown={step} style:--count={tabs.length} style:--place={tabs.indexOf(open)}>
	{#each tabs as tab (tab)}
		<button class="season-tabs__tab" type="button" role="tab" id="season-tab-{tab}" aria-controls="season-{tab}" aria-selected={tab === open} tabindex={tab === open ? 0 : -1} onclick={() => onpick(tab)}>
			<PixelIcon name={TAB_LOOK[tab].icon} size={24} />{TAB_LOOK[tab].label}
		</button>
	{/each}
	<span class="season-tabs__line" role="presentation"></span>
</div>

<style>
	.season-tabs {
		position: relative;
		display: grid;
		grid-template-columns: repeat(var(--count), minmax(0, 1fr));
	}

	.season-tabs__tab {
		display: grid;
		justify-items: center;
		align-content: center;
		gap: 0.2rem;
		min-height: 3.5rem;
		padding: 0.3rem 0 0.4rem;
		border: 0;
		background: none;
		color: var(--ink-soft);
		font-size: 0.8125rem;
		font-weight: 600;
	}

	.season-tabs__tab[aria-selected='true'] {
		color: var(--ink);
	}

	.season-tabs__tab:focus-visible {
		outline-offset: calc(-1 * var(--pixel));
	}

	.season-tabs__line {
		position: absolute;
		inset: auto auto 0 0;
		width: calc(100% / var(--count));
		height: 4px;
		background: var(--gold);
		box-shadow: 0 -1px var(--gold-low);
		translate: calc(var(--place) * 100%);
	}

	@media (prefers-reduced-motion: no-preference) {
		.season-tabs__line { transition: translate 300ms var(--settle); }
		.season-tabs__tab { transition: color 200ms; }
		.season-tabs__tab :global(.pixel-icon) { transition: translate 260ms var(--land); }
		.season-tabs__tab[aria-selected='true'] :global(.pixel-icon) { translate: 0 -2px; }
		.season-tabs__tab:active :global(.pixel-icon) { translate: 0 3px; transition-duration: 40ms; }
	}

	/* The line is tied to the pages below it, so it follows your finger when you swipe. */
	@supports (animation-timeline: --calendar) and (timeline-scope: --calendar) {
		.season-tabs__line {
			transition: none;
			animation: follow linear both;
			animation-timeline: --calendar;
		}
	}

	@keyframes follow {
		from { translate: 0; }
		to { translate: calc((var(--count) - 1) * 100%); }
	}
</style>
