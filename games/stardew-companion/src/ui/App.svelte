<script lang="ts">
	import { untrack } from 'svelte';
	import { move } from '../motion/transitions.ts';
	import { router } from '../state/route.svelte.ts';
	import { store } from '../state/save.svelte.ts';
	import { applyTheme, theme } from '../state/theme.svelte.ts';
	import { typeWords, view } from '../state/view.svelte.ts';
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
		const { screen } = route;
		const words = view.typed[screen] ?? '';
		if (words === untrack(() => view.shown[screen] ?? '')) return;
		move('glide', () => typeWords(screen, view.typed[screen]), { settle: () => router.toTop() });
	});
</script>

<div class="app">
	<div class="app__shell">
		<div class="app__top"><TopBar /></div>
		{#if open.hasSeason}<div class="app__season"><SeasonBar /></div>{/if}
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
		{#if open.find}
			<div class="app__search">{#key route.screen}<SearchField bind:value={() => view.typed[route.screen] ?? '', (words) => (view.typed[route.screen] = words)} label={open.find} />{/key}</div>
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
		grid-template: 'top' auto 'season' auto 'main' minmax(0, 1fr) 'search' auto 'tabs' auto / minmax(0, 1fr);
		height: 100%;
	}

	.app__top { grid-area: top; }
	.app__season { grid-area: season; }
	.app__main { grid-area: main; }
	.app__search { grid-area: search; }
	.app__tabs { grid-area: tabs; }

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

	.app__season {
		position: relative;
		z-index: 2;
	}

	/* It sits at the bottom, where a thumb can reach it. */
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
		.app__shell:has(:global(input[type='search']:focus)) :is(.app__tabs, .app__season) {
			display: none;
		}
	}

	/* With a mouse and a wide window, the search is at the top, next to the seasons. */
	@container app (width > 56rem) {
		.app__shell {
			grid-template:
				'top top' auto
				'season search' auto
				'main main' minmax(0, 1fr)
				'tabs tabs' auto / minmax(0, 1fr) minmax(0, 1fr);
		}

		.app__search {
			z-index: 2;
			box-shadow: 0 var(--pixel) var(--stroke);
		}

		.app__shell:not(:has(.app__season)) .app__search {
			grid-column: 1 / -1;
		}
	}
</style>
