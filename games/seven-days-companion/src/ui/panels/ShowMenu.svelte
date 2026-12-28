<script lang="ts">
	// What the player can see on top of the base while building. All of it is off at the start.
	import { layerName } from '../../engine/grid.ts';
	import { router } from '../../state/router.svelte.ts';
	import { settings } from '../../state/settings.svelte.ts';
	import { store } from '../../state/designs.svelte.ts';
	import { versions } from '../../state/versions.svelte.ts';
	import { workspace } from '../../state/workspace.svelte.ts';
	import { zombies } from '../../state/zombies.svelte.ts';
	import Icon from '../parts/Icon.svelte';
	import { rangesOf } from '../ranges.ts';

	let menu = $state<HTMLDetailsElement | null>(null);
	let isOpen = $state(false);

	interface Toggle {
		name: string;
		help: string;
		isOn: boolean;
		canUse: boolean;
		flip: () => void;
	}

	const hasRanges = $derived(rangesOf(store.grid, settings.data).length > 0);
	const toggles = $derived<Toggle[]>([
		{ name: 'Enemy paths', help: 'Where the zombies walk', isOn: workspace.showsRoute, canUse: workspace.tool !== 'path', flip: flipRoute },
		{ name: 'Load bearing', help: 'How well each block holds', isOn: workspace.showsStability, canUse: true, flip: () => (workspace.showsStability = !workspace.showsStability) },
		{ name: 'What is new', help: versions.other ? `Next to ${versions.otherName}` : 'Needs a second day or a fork', isOn: workspace.showsGrowth, canUse: versions.other !== null, flip: () => (workspace.showsGrowth = !workspace.showsGrowth) },
		{ name: 'Trap reach', help: hasRanges ? 'A ring for each trap' : 'Put a trap down, and its range in Settings', isOn: workspace.showsRanges, canUse: hasRanges, flip: () => (workspace.showsRanges = !workspace.showsRanges) },
		{ name: 'Hide what is above', help: `Only up to level ${layerName(workspace.layer)}`, isOn: workspace.isCut, canUse: true, flip: () => (workspace.isCut = !workspace.isCut) },
	]);
	const amountOn = $derived(toggles.filter((toggle) => toggle.isOn && toggle.canUse).length);

	/** With no place to walk to there is no route, so the next tap on the base chooses one. */
	function flipRoute() {
		workspace.showsRoute = !workspace.showsRoute;
		if (workspace.showsRoute && store.stand === null) {
			zombies.askForSpot();
			isOpen = false;
		} else if (!workspace.showsRoute && zombies.placesSpot) zombies.tool = 'look';
	}

	/** A tap next to the menu only closes it. It must not build a block. */
	function closeOutside(event: PointerEvent) {
		if (!isOpen || menu?.contains(event.target as Node)) return;
		isOpen = false;
		if (event.target instanceof HTMLCanvasElement) event.stopPropagation();
	}

	function openCheck() {
		isOpen = false;
		router.openSheet('check');
	}
</script>

<svelte:window onpointerdowncapture={closeOutside} />

<details class="show" bind:this={menu} bind:open={isOpen}>
	<summary class="btn"><Icon name="eye" />Show{#if amountOn}<span class="show__amount">{amountOn}</span>{/if}</summary>
	<div class="show__menu">
		{#each toggles as { name, help, isOn, canUse, flip } (name)}
			<button class="show__toggle" role="switch" aria-checked={isOn && canUse} disabled={!canUse} onclick={flip}>
				<span><strong>{name}</strong><small>{help}</small></span>
				<i class="show__box">{#if isOn && canUse}<Icon name="check" />{/if}</i>
			</button>
		{/each}
		<button class="btn show__check" onclick={openCheck}>Check and cost</button>
	</div>
</details>

<style>
	.show {
		position: relative;
	}

	.show summary {
		list-style: none;
	}

	.show summary::-webkit-details-marker {
		display: none;
	}

	.show[open] summary {
		background: var(--ink);
		color: var(--panel);
	}

	.show__amount {
		min-width: 1.35rem;
		padding: 0.1rem 0.3rem;
		border-radius: 3px;
		background: var(--hi);
		color: var(--hi-ink);
		text-align: center;
	}

	.show__menu {
		position: absolute;
		top: calc(100% + 0.4rem);
		left: 0;
		z-index: 2;
		display: grid;
		gap: 0.15rem;
		width: 17rem;
		max-height: min(26rem, 60dvh);
		padding: 0.4rem;
		border: var(--edge);
		border-radius: var(--corner);
		background: var(--panel);
		box-shadow: var(--lift);
		overflow-y: auto;
		overscroll-behavior: contain;
	}

	.show__toggle {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
		align-items: center;
		gap: 0.6rem;
		min-height: 48px;
		padding: 0.25rem 0.45rem;
		border: 0;
		border-radius: 3px;
		background: none;
		text-align: left;
		cursor: pointer;
	}

	.show__toggle:hover:not(:disabled) {
		background: var(--soft);
	}

	.show__toggle:disabled {
		opacity: 0.55;
		cursor: default;
	}

	.show__toggle strong {
		display: block;
		font: 600 1.1rem/1.1 var(--head);
	}

	.show__toggle small {
		display: block;
		font: 400 0.875rem/1.2 var(--body);
		color: var(--mute);
	}

	.show__box {
		display: grid;
		place-items: center;
		width: 28px;
		height: 28px;
		border: var(--edge);
		border-radius: 3px;
		background: var(--soft);
	}

	.show__toggle[aria-checked='true'] .show__box {
		background: var(--hi);
		color: var(--hi-ink);
	}

	.show__check {
		margin-top: 0.3rem;
	}
</style>
