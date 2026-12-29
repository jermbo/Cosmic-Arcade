<script lang="ts">
	import { store } from '../../state/designs.svelte.ts';
	import { router } from '../../state/router.svelte.ts';
	import Icon from '../parts/Icon.svelte';
</script>

<header class="top">
	<button class="btn top__bases" aria-current={router.screen === 'bases' ? 'page' : undefined} onclick={() => router.go('bases')} aria-label="All bases" title="All bases"><Icon name="bases" /><span class="top__word">Bases</span></button>
	<button class="top__name" onclick={() => router.openSheet('name')} aria-label="Name, day and plot size of {store.open.name}">
		<span>{store.open.name}</span><small>{store.open.grid.size} × {store.open.grid.size}</small>
	</button>
	<div class="top__buttons">
		<button class="btn top__fork" onclick={() => router.openSheet('versions')} aria-label="Forks. This base has {store.family.length} {store.family.length === 1 ? 'version' : 'versions'}."><Icon name="fork" />{#if store.family.length > 1}{store.family.length}{:else}<span class="top__word">Fork</span>{/if}</button>
		<button class="btn" onclick={() => router.openSheet('days')} aria-label="Day {store.open.day}. Show the base over time."><Icon name="day" />Day {store.open.day}</button>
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

	.top__bases {
		flex: none;
		padding-inline: 0.6rem;
	}

	.top__bases[aria-current] {
		background: var(--hi);
		color: var(--hi-ink);
	}

	/* On a phone, the name of the base needs the room. */
	.top__word {
		display: none;
	}

	@container app (width >= 60rem) {
		.top__word {
			display: inline;
		}
	}

	.top__name {
		flex: 1;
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
