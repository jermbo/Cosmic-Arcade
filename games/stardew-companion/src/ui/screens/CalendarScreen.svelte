<script lang="ts">
	import { onMount } from 'svelte';
	import type { Component } from 'svelte';
	import type { Season } from '../../core/types.ts';
	import { weather } from '../../motion/particles.ts';
	import { move, whenStill } from '../../motion/transitions.ts';
	import { cue } from '../../sound/cues.ts';
	import { router } from '../../state/route.svelte.ts';
	import { store } from '../../state/save.svelte.ts';
	import { view } from '../../state/view.svelte.ts';
	import BundleSection from '../season/BundleSection.svelte';
	import FestivalSection from '../season/FestivalSection.svelte';
	import FishSection from '../season/FishSection.svelte';
	import PeopleSection from '../season/PeopleSection.svelte';
	import PlantSection from '../season/PlantSection.svelte';
	import SeasonPicker from '../season/SeasonPicker.svelte';
	import SeasonTabs from '../season/SeasonTabs.svelte';
	import { tabsFor } from '../season/tabs.ts';
	import type { SeasonTab } from '../season/tabs.ts';

	const PARTS: Record<SeasonTab, Component> = {
		fish: FishSection,
		people: PeopleSection,
		festivals: FestivalSection,
		plants: PlantSection,
		bundles: BundleSection,
	};
	const tabs = $derived(tabsFor(store.farm));
	const open = $derived(tabs.includes(view.seasonTab) ? view.seasonTab : tabs[0]);

	let track: HTMLElement;
	/** The page that the track is on its way to after a tap. The pages that it passes do not count. */
	let goal: number | null = null;

	/** The pages that are built. The open one is always there, and the others follow after the move, so that nothing holds it up. */
	let built = $state<SeasonTab[]>([]);
	let round = 0;

	async function buildOthers() {
		const mine = ++round;
		built = [];
		for (const tab of tabs) {
			await whenStill();
			await new Promise((resolve) => setTimeout(resolve, 60));
			if (mine !== round) return;
			built.push(tab);
		}
	}

	onMount(() => {
		track.scrollTo({ left: tabs.indexOf(open) * track.clientWidth, behavior: 'instant' });
		buildOthers();
		return () => (round += 1);
	});

	// Each page scrolls by itself, so each one keeps its place.
	$effect(() => {
		router.setPart(track.children[tabs.indexOf(open)] as HTMLElement);
		return () => router.setPart(null);
	});

	function show(tab: SeasonTab) {
		if (tab === open) return;
		cue.tab(tabs.indexOf(tab));
		view.seasonTab = tab;
	}

	function pickTab(tab: SeasonTab) {
		if (tab === open) return router.toTop();
		show(tab);
		goal = tabs.indexOf(tab);
		track.scrollTo({ left: goal * track.clientWidth });
	}

	/** A swipe opens the page that you see the most of. */
	function followSwipe() {
		const place = Math.round(track.scrollLeft / track.clientWidth);
		if (goal === place) goal = null;
		if (goal === null && tabs[place]) show(tabs[place]);
	}

	function pickSeason(next: Season, isLater: boolean) {
		const change = () => {
			store.setSeason(next);
			buildOthers();
		};
		move(isLater ? 'later' : 'earlier', change, {
			settle: () => {
				for (const page of track.children) page.scrollTo({ top: 0, behavior: 'instant' });
			},
			onStart: () => {
				cue.season(next, isLater);
				weather(next);
			},
		});
	}
</script>

<div class="calendar">
	<h1 class="visually-hidden">Calendar: {store.season}</h1>
	<header class="calendar__head">
		<div class="calendar__bars">
			<SeasonPicker onpick={pickSeason} />
			<SeasonTabs {tabs} {open} onpick={pickTab} />
		</div>
	</header>
	<!-- The pages lie next to each other. You can tap a tab, swipe, or use the arrow keys. -->
	<div class="calendar__track" role="presentation" bind:this={track} onscroll={followSwipe} onpointerdown={() => (goal = null)}>
		{#each tabs as tab (tab)}
			{const Part = $derived(PARTS[tab])}
			<div class="calendar__panel" id="season-{tab}" role="tabpanel" aria-labelledby="season-tab-{tab}" inert={tab !== open}>
				{#if tab === open || built.includes(tab)}<div class="calendar__sheet stack"><Part /></div>{/if}
			</div>
		{/each}
	</div>
</div>

<style>
	.calendar {
		--side: max(0.75rem, (100cqi - 72rem) / 2);
		timeline-scope: --calendar;
		flex: 1;
		display: flex;
		flex-direction: column;
		min-height: 20rem;
	}

	.calendar__head {
		position: relative;
		z-index: 2;
		padding: 0.5rem var(--side) 0;
		background: var(--panel);
		box-shadow: 0 var(--pixel) var(--stroke);
	}

	.calendar__bars {
		display: grid;
		gap: 0.35rem;
	}

	/* Room for both next to each other, also on a phone that lies on its side. */
	@container page (width > 44rem) {
		.calendar__bars {
			grid-template-columns: 1fr 1fr;
			align-items: center;
			gap: 1.5rem;
		}
	}

	.calendar__track {
		flex: 1;
		display: grid;
		grid-auto-flow: column;
		grid-auto-columns: 100%;
		min-height: 0;
		overflow: auto hidden;
		overscroll-behavior-x: contain;
		scroll-snap-type: x mandatory;
		scroll-timeline: --calendar x;
		scrollbar-width: none;
	}

	.calendar__panel {
		min-height: 0;
		overflow: hidden auto;
		overscroll-behavior-y: contain;
		scroll-snap-align: start;
		scroll-snap-stop: always;
	}

	/* The space is in here, so that the title of a section can stick to the very top. */
	.calendar__sheet {
		padding: 0.9rem var(--side) 2rem;
	}

	@media (prefers-reduced-motion: no-preference) {
		.calendar__track,
		.calendar__panel {
			scroll-behavior: smooth;
		}
	}
</style>
