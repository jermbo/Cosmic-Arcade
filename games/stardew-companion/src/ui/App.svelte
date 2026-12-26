<script lang="ts">
	import { untrack } from 'svelte';
	import { move } from '../motion/transitions.ts';
	import { router } from '../state/route.svelte.ts';
	import { store } from '../state/save.svelte.ts';
	import { applyTheme, theme } from '../state/theme.svelte.ts';
	import { view } from '../state/view.svelte.ts';
	import { setInstrument, setMood } from '../sound/player.ts';
	import SearchField from './parts/SearchField.svelte';
	import BundlesScreen from './screens/BundlesScreen.svelte';
	import CalendarScreen from './screens/CalendarScreen.svelte';
	import FarmEditScreen from './screens/FarmEditScreen.svelte';
	import FarmNewScreen from './screens/FarmNewScreen.svelte';
	import FarmsScreen from './screens/FarmsScreen.svelte';
	import ItemScreen from './screens/ItemScreen.svelte';
	import RemixScreen from './screens/RemixScreen.svelte';
	import SeasonScreen from './screens/SeasonScreen.svelte';
	import SearchScreen from './screens/SearchScreen.svelte';
	import SettingsScreen from './screens/SettingsScreen.svelte';
	import VillagerScreen from './screens/VillagerScreen.svelte';
	import VillagersScreen from './screens/VillagersScreen.svelte';
	import { isSection } from './season/sections.ts';
	import Notices from './shell/Notices.svelte';
	import TabBar from './shell/TabBar.svelte';
	import TopBar from './shell/TopBar.svelte';

	const route = $derived(router.route);
	const farm = $derived(route.id ? store.getFarm(route.id) : null);
	let scroller = $state<HTMLElement | null>(null);

	$effect(applyTheme);
	$effect(() => setInstrument(store.sound === 'off' ? null : store.sound));
	$effect(() => setMood({ season: store.season, isNight: theme.isDark }));
	$effect(() => router.setScroller(scroller));

	// The words in the box change at once. The list follows them, and its rows move to their new place.
	$effect(() => {
		const { query, villagerQuery } = view;
		if (query === untrack(() => view.shownQuery) && villagerQuery === untrack(() => view.shownVillagerQuery)) return;
		move('glide', () => {
			view.shownQuery = query;
			view.shownVillagerQuery = villagerQuery;
		}, { settle: router.toTop });
	});
</script>

<div class="app">
	<div class="app__shell">
		<div class="app__top"><TopBar /></div>
		<main class="app__main" bind:this={scroller}>
			<div class="app__page">
				<Notices />
				{#key `${route.screen}/${route.id}`}
					{#if route.screen === 'item' && route.id}
						<ItemScreen id={route.id} />
					{:else if route.screen === 'villager' && route.id}
						<VillagerScreen id={route.id} />
					{:else if route.screen === 'calendar'}
						<CalendarScreen />
					{:else if route.screen === 'season' && isSection(route.id)}
						<SeasonScreen id={route.id} />
					{:else if route.screen === 'villagers'}
						<VillagersScreen />
					{:else if route.screen === 'bundles'}
						<BundlesScreen openId={route.id} />
					{:else if route.screen === 'farms'}
						<FarmsScreen />
					{:else if route.screen === 'farm-new'}
						<FarmNewScreen />
					{:else if route.screen === 'farm-edit' && farm}
						<FarmEditScreen {farm} />
					{:else if route.screen === 'farm-setup' && farm}
						<RemixScreen {farm} />
					{:else if route.screen === 'settings'}
						<SettingsScreen />
					{:else}
						<SearchScreen />
					{/if}
				{/key}
			</div>
		</main>
		{#if route.screen === 'search'}
			<div class="app__search"><SearchField bind:value={view.query} label="Item, villager or bundle" /></div>
		{:else if route.screen === 'villagers'}
			<div class="app__search"><SearchField bind:value={view.villagerQuery} label="Find a villager" /></div>
		{/if}
		<div class="app__tabs"><TabBar /></div>
	</div>
</div>

<style>
	.app {
		container: app / size;
		position: fixed;
		inset: 0;
		/* visible-area.ts sets these when the keyboard of an iPhone covers a part of the page. */
		top: var(--visible-top, 0);
		height: var(--visible-height, 100dvh);
	}

	.app__shell {
		display: grid;
		grid-template-rows: auto minmax(0, 1fr) auto auto;
		height: 100%;
	}

	.app__main {
		container: page / inline-size;
		overflow-y: auto;
		overscroll-behavior: contain;
		background: conic-gradient(var(--page-dot) 25%, transparent 0 50%, var(--page-dot) 0 75%, transparent 0) 0 0 / 24px 24px var(--page);
	}

	.app__page {
		width: min(100%, 72rem);
		margin-inline: auto;
		padding: 1rem max(0.75rem, env(safe-area-inset-right)) 2rem max(0.75rem, env(safe-area-inset-left));
	}

	.app__top {
		position: relative;
		z-index: 2;
	}

	.app__search {
		position: relative;
		z-index: 1;
		background: var(--panel);
		box-shadow: 0 calc(-1 * var(--pixel)) var(--stroke);
	}

	.app__tabs {
		position: relative;
		z-index: 2;
	}

	/* The keyboard is open: the results need the room more than the tabs do. */
	@container app (height < 27rem) {
		.app__shell:has(:global(input[type='search']:focus)) .app__tabs {
			display: none;
		}
	}
</style>
