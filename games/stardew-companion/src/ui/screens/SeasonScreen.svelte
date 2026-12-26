<script lang="ts">
	import type { Component } from 'svelte';
	import type { Season } from '../../core/types.ts';
	import { move } from '../../motion/transitions.ts';
	import { weather } from '../../motion/weather.ts';
	import { cue } from '../../sound/cues.ts';
	import { store } from '../../state/save.svelte.ts';
	import PageHead from '../parts/PageHead.svelte';
	import PixelIcon from '../parts/PixelIcon.svelte';
	import BundleSection from '../season/BundleSection.svelte';
	import FishSection from '../season/FishSection.svelte';
	import GiftSection from '../season/GiftSection.svelte';
	import LastChanceSection from '../season/LastChanceSection.svelte';
	import PlantSection from '../season/PlantSection.svelte';
	import SeasonPicker from '../season/SeasonPicker.svelte';
	import { SECTION } from '../season/sections.ts';
	import type { SectionId } from '../season/sections.ts';
	import WildSection from '../season/WildSection.svelte';

	let { id }: { id: SectionId } = $props();

	const PARTS: Record<SectionId, Component> = {
		'last-chance': LastChanceSection,
		fish: FishSection,
		plant: PlantSection,
		wild: WildSection,
		bundles: BundleSection,
		gifts: GiftSection,
	};
	const section = $derived(SECTION[id]);
	const Part = $derived(PARTS[id]);

	/** What is in both seasons slides to its new place. The rest comes and goes. */
	function pick(next: Season, isLater: boolean) {
		move('glide', () => store.setSeason(next), {
			onStart: () => {
				cue.season(next, isLater);
				weather(next);
			},
		});
	}
</script>

<div class="stack">
	<PageHead title={section.title(store.season)}>
		{#snippet picture()}<span class="season-page__icon panel" data-part="picture"><PixelIcon name={section.icon} size={36} /></span>{/snippet}
	</PageHead>
	<SeasonPicker onpick={pick} />
	<Part />
</div>

<style>
	.season-page__icon {
		flex: none;
		display: grid;
		place-items: center;
		width: 3.5rem;
		height: 3.5rem;
	}
</style>
