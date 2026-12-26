<script lang="ts">
	import type { Component } from 'svelte';
	import type { Season } from '../../core/types.ts';
	import { move } from '../../motion/transitions.ts';
	import { weather } from '../../motion/weather.ts';
	import { cue } from '../../sound/cues.ts';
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
	const Part = $derived(PARTS[open]);

	/** The month is a page on the wall, and it swings away. In the lists, each row goes to its new place. */
	function pickSeason(next: Season, isLater: boolean) {
		const kind = open !== 'festivals' ? 'glide' : isLater ? 'later' : 'earlier';
		move(kind, () => store.setSeason(next), {
			onStart: () => {
				cue.season(next, isLater);
				weather(next);
			},
		});
	}

	let content: HTMLElement;

	function pickTab(next: SeasonTab) {
		const page = content.closest('.app__main')!;
		const before = page.scrollTop;
		cue.tab(tabs.indexOf(next));
		move(tabs.indexOf(next) > tabs.indexOf(open) ? 'next' : 'previous', () => (view.seasonTab = next), {
			// Far down in a list, the new tab still starts at its top. The old one leaves from where it was.
			settle: () => {
				const bar = content.previousElementSibling!.getBoundingClientRect();
				const hidden = bar.bottom + parseFloat(getComputedStyle(content.parentElement!).rowGap) - content.getBoundingClientRect().top;
				if (hidden > 0) page.scrollTop -= hidden;
				document.documentElement.style.setProperty('--scrolled', `${page.scrollTop - before}px`);
			},
		});
	}
</script>

<div class="stack">
	<h1 class="visually-hidden">Calendar: {store.season}</h1>
	<SeasonPicker onpick={pickSeason} />
	<SeasonTabs {tabs} {open} onpick={pickTab} />
	<div class="stack season-view" id="season-view" role="tabpanel" aria-labelledby="season-tab-{open}" bind:this={content}><Part /></div>
</div>
