<script lang="ts">
	import { untrack } from 'svelte';
	import { move } from '../motion/transitions.ts';
	import { router } from '../state/route.svelte.ts';
	import { store } from '../state/save.svelte.ts';
	import { applyTheme, theme } from '../state/theme.svelte.ts';
	import { view } from '../state/view.svelte.ts';
	import { setInstrument, setMood } from '../sound/player.ts';
	import SearchField from './parts/SearchField.svelte';
	import { screenFor } from './screens.ts';
	import Notices from './shell/Notices.svelte';
	import SeasonBar from './shell/SeasonBar.svelte';
	import TabBar from './shell/TabBar.svelte';
	import TopBar from './shell/TopBar.svelte';

	const route = $derived(router.route);
	const open = $derived(screenFor(route));
	let page = $state<HTMLElement | null>(null);
	/** The page below the season buttons scrolls by itself, so a new season moves only that part. */
	let sheet = $state<HTMLElement | null>(null);

	$effect(applyTheme);
	$effect(() => setInstrument(store.sound === 'off' ? null : store.sound));
	$effect(() => setMood({ season: store.season, isNight: theme.isDark }));
	$effect(() => router.setPage(page));
	$effect(() => router.setPart(sheet));

	// The words in the box change at once. The list follows them, and its rows move to their new place.
	$effect(() => {
		const { query, villagerQuery } = view;
		if (query === untrack(() => view.shownQuery) && villagerQuery === untrack(() => view.shownVillagerQuery)) return;
		move('glide', () => {
			view.shownQuery = query;
			view.shownVillagerQuery = villagerQuery;
		}, { settle: () => router.toTop() });
	});
</script>

<div class="app">
	<div class="app__shell">
		<div class="app__top">
			<TopBar />
			{#if open.hasSeason}<SeasonBar />{/if}
		</div>
		{#snippet screen()}
			<div class="app__page">
				<Notices />
				{#key `${route.screen}/${route.id}`}
					<open.Part {...open.props} />
				{/key}
			</div>
		{/snippet}
		<main class="app__main" bind:this={page}>
			{#if open.hasSeason}
				<div class="app__sheet" bind:this={sheet}>{@render screen()}</div>
			{:else}
				{@render screen()}
			{/if}
		</main>
		{#if route.screen === 'search'}
			<div class="app__search"><SearchField bind:value={view.query} label="Item, animal, villager, bundle" /></div>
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

	.app__sheet {
		height: 100%;
		overflow-y: auto;
		overscroll-behavior: contain;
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
