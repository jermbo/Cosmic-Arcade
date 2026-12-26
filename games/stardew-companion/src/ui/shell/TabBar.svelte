<script lang="ts">
	import type { IconName } from '../../art/icons.ts';
	import { link, router } from '../../state/route.svelte.ts';
	import type { Tab } from '../../state/route.svelte.ts';
	import { store } from '../../state/save.svelte.ts';
	import { view } from '../../state/view.svelte.ts';
	import type { SoundName } from '../../sound/score.ts';
	import PixelIcon from '../parts/PixelIcon.svelte';

	const tabs = $derived<{ tab: Tab; icon: IconName; label: string; sound: SoundName }[]>([
		{ tab: 'search', icon: 'search', label: 'Search', sound: 'first' },
		{ tab: 'calendar', icon: 'calendar', label: 'Calendar', sound: 'second' },
		{ tab: 'villagers', icon: 'heart', label: 'Villagers', sound: 'third' },
		{ tab: 'bundles', icon: 'bundle', label: store.farm?.route === 'joja' ? 'Joja' : 'Bundles', sound: 'fourth' },
	]);

	/** A tap on the screen that is already open starts it fresh: no search words, and at the top. */
	function restart(tab: Tab) {
		if (router.route.screen !== tab) return;
		if (tab === 'search') view.query = '';
		if (tab === 'villagers') view.villagerQuery = '';
		router.toTop();
	}
</script>

<nav class="tab-bar" aria-label="Main">
	{#each tabs as { tab, icon, label, sound } (tab)}
		<a class="tab-bar__tab" href={link(tab)} data-sound={sound} aria-current={router.tab === tab ? 'page' : undefined} onclick={() => restart(tab)}>
			<PixelIcon name={icon} size={28} />
			{label}
		</a>
	{/each}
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

	.tab-bar__tab {
		flex: 1 1 0;
		display: grid;
		justify-items: center;
		align-content: center;
		gap: 0.15rem;
		max-width: 11rem;
		min-height: 3.75rem;
		color: var(--wood-ink);
		font-size: 0.8125rem;
		font-weight: 600;
		text-decoration: none;
	}

	.tab-bar__tab:focus-visible {
		outline-offset: calc(-1 * var(--pixel));
	}

	/* The open tab looks like a page that comes up out of the wood. */
	.tab-bar__tab[aria-current] {
		background: var(--panel);
		color: var(--ink);
		box-shadow:
			calc(-1 * var(--pixel)) 0 var(--stroke),
			var(--pixel) 0 var(--stroke),
			inset 0 var(--pixel) var(--gold);
	}
</style>
