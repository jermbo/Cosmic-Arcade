<script lang="ts">
	// All that the player can do with the part they hold, and what goes well with it.
	// While they add to a line, there is only one thing here: how to end it.
	import type { Snippet } from 'svelte';
	import { actions } from '../../state/build/actions.svelte.ts';
	import { hand } from '../../state/build/hand.svelte.ts';
	import { lines } from '../../state/build/lines.svelte.ts';
	import { suggesting } from '../../state/build/suggestions.svelte.ts';
	import Icon from '../parts/Icon.svelte';
	import type { IconName } from '../parts/icons.ts';

	/** `first` and `after` go around what can be added, so a phone needs only two rows. */
	const { isFloating = false, first, after }: { isFloating?: boolean; first?: Snippet; after?: Snippet } = $props();

	const ACTIONS: { name: string; icon: IconName; key: string; act: () => void }[] = [
		{ name: 'Copy', icon: 'copy', key: 'Ctrl or ⌘ D', act: actions.copy },
		{ name: 'Turn', icon: 'turn', key: 'R', act: actions.turn },
		{ name: 'Up', icon: 'up', key: 'Page up', act: () => actions.nudge(0, 0, 1) },
		{ name: 'Down', icon: 'down', key: 'Page down', act: () => actions.nudge(0, 0, -1) },
		{ name: 'Delete', icon: 'trash', key: 'Delete', act: actions.remove },
	];
	const hasSecond = $derived(Boolean(lines.canAdd || suggesting.all.length || first || after));

	let isNaming = $state(false);
	let name = $state('');

	function savePart(event: SubmitEvent) {
		event.preventDefault();
		actions.savePart(name.trim() || 'My part');
		isNaming = false;
		name = '';
	}
</script>

<div class={['live', isFloating ? 'live--floating' : 'live--docked']}>
	{#if lines.isAdding}
		<div class="live__row">
			{#if isFloating}<strong>You are adding to the {actions.name.toLowerCase()}</strong>{/if}
			<button class="live__done" onclick={actions.done} title="Done (Enter)"><Icon name="check" size={20} />Done</button>
		</div>
	{:else if isNaming}
		<form class="live__row live__form" onsubmit={savePart}>
			<!-- svelte-ignore a11y_autofocus -->
			<input class="field" bind:value={name} maxlength="40" placeholder="Name of the part" aria-label="Name of the part" autofocus />
			<button class="live__done">Save</button>
			<button type="button" onclick={() => (isNaming = false)}>Cancel</button>
		</form>
	{:else}
		{#if hasSecond}
			<div class="live__second">
				{@render first?.()}
				<div class="live__row live__row--more" role="group" aria-label="Add to it">
					{#if lines.canAdd}<button class="live__add" onclick={() => lines.startAdding()}><i><Icon name="plus" size={16} /></i>Add a piece</button>{/if}
					{#each suggesting.all as { name, isAdding, act } (name)}
						<button class="live__add" onclick={act}>{#if isAdding}<i><Icon name="plus" size={16} /></i>{:else}<Icon name="close" size={18} />{/if}{name}</button>
					{/each}
					{@render after?.()}
				</div>
			</div>
		{/if}
		<div class="live__row" role="group" aria-label="{actions.name}: what to do">
			{#if isFloating}<strong>{actions.name}</strong>{/if}
			{#if hand.tool === 'build'}<button onclick={() => actions.useTool('select')} title="Move (V)"><Icon name="move" size={20} />Move</button>{/if}
			{#each ACTIONS as { name, icon, key, act } (name)}<button onclick={act} title="{name} ({key})"><Icon name={icon} size={20} />{name}</button>{/each}
			{#if actions.oneCell !== null}<button onclick={actions.buildWithThis} title="Build with this block"><Icon name="pick" size={20} />Use this</button>{/if}
			<button onclick={() => (isNaming = true)} title="Save as part, for all your bases"><Icon name="save" size={20} />Save as part</button>
		</div>
	{/if}
</div>

<style>
	.live {
		display: grid;
		gap: 0.35rem;
	}

	.live__row {
		display: flex;
		align-items: center;
		max-width: 100%;
		border: var(--edge);
		border-radius: var(--corner);
		background: var(--panel);
	}

	.live__form {
		padding: 0.2rem;
		gap: 0.3rem;
	}

	button {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 0.35rem;
		min-height: 42px;
		padding: 0 0.65rem;
		border: 0;
		border-radius: var(--corner);
		background: none;
		color: inherit;
		font: 600 1.02rem/1 var(--head);
		white-space: nowrap;
		cursor: pointer;
	}

	button:not(.live__done):hover {
		background: var(--soft);
	}

	strong {
		padding: 0 0.7rem 0 0.8rem;
		font: 700 1.1rem/1 var(--head);
	}

	.live__done {
		padding-inline: 1.1rem;
		background: var(--hi);
		color: var(--hi-ink);
	}

	/* The same green plus as in the view. */
	.live__add i {
		display: grid;
		place-items: center;
		width: 22px;
		height: 22px;
		border: 2px solid #14180f;
		border-radius: 6px;
		background: var(--hi);
		color: #14180f;
	}

	.live--floating {
		justify-items: center;
	}

	.live--floating .live__row {
		flex-wrap: wrap;
		justify-content: center;
		box-shadow: var(--lift);
	}

	.live--floating .live__second {
		max-width: 100%;
	}

	.live--docked .live__second {
		display: flex;
		gap: 0.4rem;
	}

	.live--docked .live__row {
		overflow-x: auto;
		scrollbar-width: none;
	}

	.live--docked .live__row--more {
		gap: 0.35rem;
		border: 0;
	}

	.live--docked .live__row > button {
		flex: 1 0 auto;
		flex-direction: column;
		gap: 0.15rem;
		min-height: 52px;
		font-size: 0.95rem;
	}

	.live--docked .live__row > .live__add,
	.live--docked .live__row > .live__done {
		flex-direction: row;
		gap: 0.4rem;
		min-height: 48px;
		font-size: 1.02rem;
	}

	.live--docked .live__add {
		background: var(--soft);
	}
</style>
