<script lang="ts">
	import { store } from '../../state/designs.svelte.ts';
	import { router } from '../../state/router.svelte.ts';
	import Icon from '../parts/Icon.svelte';
</script>

<header class="top">
	<button class="top__name" onclick={() => router.openSheet('name')} aria-label="Name, day and plot size of {store.open.name}">
		<span>{store.open.name}</span><small>{store.open.grid.size} × {store.open.grid.size}</small>
	</button>
	<div class="top__buttons">
		<button class="btn" onclick={() => router.openSheet('days')} aria-label="Day {store.open.day}. Show the base over time."><Icon name="day" />Day {store.open.day}</button>
		{#if router.screen === 'design'}
			<button class="btn btn--icon" disabled={!store.canUndo} onclick={() => store.undo()} aria-label="Undo"><Icon name="undo" /></button>
			<button class="btn btn--icon" disabled={!store.canRedo} onclick={() => store.redo()} aria-label="Redo"><Icon name="redo" /></button>
		{/if}
		<button class="btn btn--icon" onclick={() => router.openSheet('settings')} aria-label="Settings"><Icon name="settings" /></button>
	</div>
</header>

<style>
	.top {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.75rem;
		padding: calc(0.45rem + env(safe-area-inset-top)) max(0.6rem, env(safe-area-inset-right)) 0.45rem max(0.6rem, env(safe-area-inset-left));
	}

	.top__name {
		display: grid;
		justify-items: start;
		min-height: 44px;
		align-content: center;
		padding: 0;
		border: 0;
		background: none;
		font: 700 1.35rem/1.05 var(--head);
		text-align: left;
		cursor: pointer;
	}

	.top__name span {
		max-width: 100%;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.top__name small {
		font: 600 0.9375rem/1.1 var(--head);
		color: var(--mute);
	}

	.top__buttons {
		display: flex;
		flex: none;
		gap: 0.4rem;
	}
</style>
