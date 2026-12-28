<script lang="ts">
	import { router } from '../../state/router.svelte.ts';
	import type { Screen } from '../../state/router.svelte.ts';
	import Icon from '../parts/Icon.svelte';
	import type { IconName } from '../parts/icons.ts';

	const TABS: { screen: Screen; name: string; icon: IconName }[] = [
		{ screen: 'build', name: 'Build', icon: 'build' },
		{ screen: 'construction', name: 'Construction', icon: 'design' },
		{ screen: 'bases', name: 'Bases', icon: 'bases' },
	];
	/** A test is a part of Build. */
	const openTab = $derived(router.screen === 'test' ? 'build' : router.screen);
</script>

<nav class="tabs" aria-label="Screens">
	{#each TABS as { screen, name, icon } (screen)}
		<button class="tabs__tab" aria-current={openTab === screen ? 'page' : undefined} onclick={() => router.go(screen)}><Icon name={icon} />{name}</button>
	{/each}
</nav>

<style>
	.tabs {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		padding-bottom: env(safe-area-inset-bottom);
	}

	.tabs__tab {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 0.1rem;
		min-height: 54px;
		border: 0;
		background: none;
		font: 600 1rem/1 var(--head);
		cursor: pointer;
	}

	.tabs__tab[aria-current='page'] {
		background: var(--hi);
		color: var(--hi-ink);
	}

	.tabs__tab:focus-visible {
		outline-offset: -3px;
	}

	@container app (width >= 60rem) {
		.tabs {
			display: flex;
			gap: 0.3rem;
			padding: 0;
			height: 100%;
		}

		.tabs__tab {
			flex-direction: row;
			gap: 0.45rem;
			padding: 0 1.1rem;
			font-size: 1.15rem;
		}
	}
</style>
