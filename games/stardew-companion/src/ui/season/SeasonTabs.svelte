<script lang="ts">
	import PixelIcon from '../parts/PixelIcon.svelte';
	import { TAB_LOOK } from './tabs.ts';
	import type { SeasonTab } from './tabs.ts';

	let { tabs, open, onpick }: { tabs: SeasonTab[]; open: SeasonTab; onpick: (tab: SeasonTab) => void } = $props();
</script>

<!-- It stays at the top while you scroll, so the next tab is always one tap away. -->
<div class="season-tabs" data-sound="none" role="tablist" aria-label="About this season">
	{#each tabs as tab (tab)}
		<button class="season-tabs__tab" type="button" role="tab" id="season-tab-{tab}" aria-controls="season-view" aria-selected={tab === open} onclick={() => tab !== open && onpick(tab)}>
			<PixelIcon name={TAB_LOOK[tab].icon} size={24} />{TAB_LOOK[tab].label}
		</button>
	{/each}
</div>

<style>
	.season-tabs {
		position: sticky;
		z-index: 2;
		top: var(--pixel);
		display: grid;
		grid-auto-flow: column;
		grid-auto-columns: 1fr;
		margin-inline: var(--pixel);
		background: var(--panel-low);
		box-shadow:
			0 calc(-1 * var(--pixel)) var(--stroke),
			0 var(--pixel) var(--stroke),
			calc(-1 * var(--pixel)) 0 var(--stroke),
			var(--pixel) 0 var(--stroke);
	}

	.season-tabs__tab {
		display: grid;
		justify-items: center;
		align-content: center;
		gap: 0.2rem;
		min-width: 0;
		min-height: 3.5rem;
		padding: 0.4rem 0;
		border: 0;
		background: none;
		color: var(--ink-soft);
		font-size: 0.8125rem;
		font-weight: 600;
	}

	.season-tabs__tab[aria-selected='true'] {
		background: var(--panel);
		color: var(--ink);
		box-shadow: inset 0 -4px var(--gold);
	}

	@media (prefers-reduced-motion: no-preference) {
		.season-tabs__tab :global(.pixel-icon) { transition: transform 180ms var(--land); }
		.season-tabs__tab:active :global(.pixel-icon) { transform: translateY(3px); transition-duration: 40ms; }
		.season-tabs__tab[aria-selected='true'] :global(.pixel-icon) { animation: 420ms var(--land) hop; }
	}

	@keyframes hop {
		from { transform: translateY(6px) scale(0.8); }
	}
</style>
