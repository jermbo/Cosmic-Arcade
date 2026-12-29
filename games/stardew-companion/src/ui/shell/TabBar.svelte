<script lang="ts">
	import type { IconName } from '../../art/icons.ts';
	import { link, router, TABS } from '../../state/route.svelte.ts';
	import type { Tab } from '../../state/route.svelte.ts';
	import { store } from '../../state/save.svelte.ts';
	import { view } from '../../state/view.svelte.ts';
	import { cue } from '../../sound/cues.ts';
	import PixelIcon from '../parts/PixelIcon.svelte';

	const tabs = $derived<{ tab: Tab; icon: IconName; label: string }[]>([
		{ tab: 'search', icon: 'search', label: 'Search' },
		{ tab: 'calendar', icon: 'calendar', label: 'Calendar' },
		{ tab: 'villagers', icon: 'heart', label: 'Villagers' },
		{ tab: 'bundles', icon: 'bundle', label: store.farm?.route === 'joja' ? 'Joja' : 'Bundles' },
	]);

	/** A tap on the screen that is already open starts it fresh: no search words, and at the top. */
	function press(tab: Tab) {
		cue.tab(TABS.indexOf(tab));
		if (router.route.screen !== tab) return;
		if (tab === 'search') view.query = '';
		if (tab === 'villagers') view.villagerQuery = '';
		router.toTop();
	}
</script>

<nav class="tab-bar" aria-label="Main" data-sound="none">
	<div class="tab-bar__keys" style:--count={TABS.length} style:--place={TABS.indexOf(router.tab)}>
	<span class="tab-bar__page" aria-hidden="true"></span>
	{#each tabs as { tab, icon, label } (tab)}
		<a class="tab-bar__tab tab-bar__tab--{tab}" href={link(tab)} aria-current={router.tab === tab ? 'page' : undefined} onclick={() => press(tab)}>
			<PixelIcon name={icon} size={28} />
			{label}
		</a>
	{/each}
	</div>
</nav>

<style>
	.tab-bar {
		display: flex;
		justify-content: center;
		padding: 0 env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left);
		background: var(--wood);
		box-shadow:
			0 calc(-1 * var(--pixel)) var(--stroke),
			inset 0 var(--pixel) var(--wood-high);
	}

	.tab-bar__keys {
		position: relative;
		display: grid;
		grid-template-columns: repeat(var(--count), minmax(0, 1fr));
		width: min(100%, 44rem);
	}

	.tab-bar__tab {
		position: relative;
		display: grid;
		justify-items: center;
		align-content: center;
		gap: 0.15rem;
		min-height: 3.75rem;
		color: var(--wood-ink);
		font-size: 0.8125rem;
		font-weight: 600;
		text-decoration: none;
	}

	.tab-bar__tab:focus-visible {
		outline-offset: calc(-1 * var(--pixel));
	}

	.tab-bar__tab[aria-current] {
		color: var(--ink);
	}

	/* The open tab is a paper card in the wood. It slides to the tab that you press. */
	.tab-bar__page {
		position: absolute;
		inset: 0 auto 0 0;
		width: calc(100% / var(--count));
		transform: translateX(calc(var(--place) * 100%));
		background: var(--panel);
		box-shadow:
			calc(-1 * var(--pixel)) 0 var(--stroke),
			var(--pixel) 0 var(--stroke),
			inset 0 var(--pixel) var(--gold);
	}

	/* The card slides over, and the icon on it hops up when the card arrives. */
	@media (prefers-reduced-motion: no-preference) {
		.tab-bar__page { transition: transform 360ms var(--settle); }
		.tab-bar__tab { transition: color 160ms; }
		.tab-bar__tab :global(.pixel-icon) { transition: transform 180ms var(--land); }
		.tab-bar__tab:active :global(.pixel-icon) { transform: translateY(3px); transition-duration: 40ms; }
		.tab-bar__tab[aria-current] :global(.pixel-icon) { animation: 420ms ease-out hop; }
	}

	@keyframes hop {
		30% { transform: translateY(-6px) scale(0.96, 1.06); }
		62% { transform: translateY(0) scale(1.08, 0.9); }
	}
</style>
