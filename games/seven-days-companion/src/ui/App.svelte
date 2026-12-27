<script lang="ts">
	import { watchBase } from '../state/analysis.svelte.ts';
	import { store } from '../state/designs.svelte.ts';
	import { applyMood, look } from '../state/look.svelte.ts';
	import { router } from '../state/router.svelte.ts';
	import { settings } from '../state/settings.svelte.ts';
	import { update } from '../state/update.svelte.ts';
	import { watchZombies } from '../state/zombies.svelte.ts';
	import DaysPanel from './panels/DaysPanel.svelte';
	import NamePanel from './panels/NamePanel.svelte';
	import SettingsPanel from './panels/SettingsPanel.svelte';
	import Sheet from './parts/Sheet.svelte';
	import BasesScreen from './screens/BasesScreen.svelte';
	import BuildScreen from './screens/BuildScreen.svelte';
	import DesignScreen from './screens/DesignScreen.svelte';
	import ZombiesScreen from './screens/ZombiesScreen.svelte';
	import TabBar from './shell/TabBar.svelte';
	import TopBar from './shell/TopBar.svelte';

	let width = $state(0);
	$effect.pre(() => {
		look.width = width;
	});
	$effect(applyMood);
	watchBase();
	watchZombies();
</script>

<div class="app" bind:clientWidth={width}>
	<div class="app__frame">
		<div class="app__top"><TopBar /></div>
		{#if settings.isFull}
			<p class="app__notice" role="alert">This browser has no room left, so your last change is not saved. Delete a base you do not need.</p>
		{:else if update.isReady}
			<p class="app__notice" role="status">There is a new version. <button class="btn" onclick={update.install}>Use it now</button> <button class="btn" onclick={update.later}>Later</button></p>
		{/if}
		<main class="app__main">
			{#if width}
				{#if router.screen === 'zombies'}
					<ZombiesScreen />
				{:else if router.screen === 'build'}
					<BuildScreen />
				{:else if router.screen === 'bases'}
					<BasesScreen />
				{:else}
					<DesignScreen />
				{/if}
			{/if}
		</main>
		<div class="app__tabs"><TabBar /></div>
	</div>
</div>

{#if router.sheet === 'settings'}
	<Sheet title="Settings"><SettingsPanel /></Sheet>
{:else if router.sheet === 'name'}
	<Sheet title="This base"><NamePanel /></Sheet>
{:else if router.sheet === 'days'}
	<Sheet title="{store.open.name}, over time"><DaysPanel /></Sheet>
{/if}

<style>
	.app {
		container: app / inline-size;
		position: fixed;
		inset: 0;
		background: var(--page);
	}

	.app__frame {
		display: grid;
		grid-template: 'top' auto 'notice' auto 'main' minmax(0, 1fr) 'tabs' auto / minmax(0, 1fr);
		height: 100%;
	}

	.app__top {
		grid-area: top;
		border-bottom: var(--edge);
		background: var(--panel);
	}

	.app__notice {
		grid-area: notice;
		padding: 0.5rem 0.75rem;
		border-bottom: var(--edge);
		background: var(--hi);
		color: var(--hi-ink);
	}

	.app__main {
		grid-area: main;
	}

	.app__tabs {
		grid-area: tabs;
		border-top: var(--edge);
		background: var(--panel);
	}

	@container app (width >= 60rem) {
		.app__frame {
			grid-template: 'tabs top' auto 'notice notice' auto 'main main' minmax(0, 1fr) / auto minmax(0, 1fr);
		}

		.app__tabs {
			border-top: 0;
			border-bottom: var(--edge);
			border-right: var(--edge);
		}
	}
</style>
