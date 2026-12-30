<script lang="ts">
	// The panel next to the view on a wide screen: all about the tool, the part in the hand, or the part that is selected.
	import { heldName } from '../../engine/build/hand.ts';
	import { actions } from '../../state/build/actions.svelte.ts';
	import { hand } from '../../state/build/hand.svelte.ts';
	import { hands } from '../../state/build/live.svelte.ts';
	import { workspace } from '../../state/workspace.svelte.ts';
	import { FLY_KEYS } from '../parts/fly-keys.ts';
	import Icon from '../parts/Icon.svelte';
	import Checklist from './Checklist.svelte';
	import Library from './Library.svelte';
	import Options from './Options.svelte';
	import PartIcon from './PartIcon.svelte';

	const KEYS = [
		{ key: 'G', text: 'walk there, where the mouse is' },
		{ key: 'Alt + drag', text: 'drag out a copy' },
		{ key: 'Shift + click', text: 'add another part' },
		{ key: 'Arrow keys', text: 'move one block' },
	];
	const MOUSE = [
		{ keys: ['Drag'], text: 'take hold of the base and move it' },
		{ keys: ['Right drag'], text: 'turn around what is under the mouse' },
		{ keys: ['Wheel'], text: 'zoom to what is under the mouse' },
		{ keys: ['Shift + drag'], text: 'turn without a right button' },
	];
	const ALWAYS = [
		{ keys: ['Space + drag'], text: 'move' },
		{ keys: ['Right drag'], text: 'turn' },
		{ keys: ['Shift + right drag'], text: 'move without Space' },
	];
	const hasOneLevel = $derived(workspace.isCut || workspace.view !== 'model');
</script>

{#snippet caps(keys: string[])}<span class="keys__caps">{#each keys as key (key)}<kbd>{key}</kbd>{/each}</span>{/snippet}

{#if hand.tool === 'build'}
	<section class="held">
		<PartIcon held={hand.held} size={76} />
		<div>
			<small>In your hand</small>
			<h2>{heldName(hand.held)}</h2>
			<div class="held__buttons">
				<button class="btn" onclick={actions.turn}><Icon name="turn" size={18} />Turn<kbd>R</kbd></button>
				{#if hand.canTip}<button class="btn" onclick={actions.tip}><Icon name="tip" size={18} />Tip<kbd>T</kbd></button>{/if}
			</div>
		</div>
	</section>
	<Options />
	<Library />
{:else if hand.tool === 'select' && hands.live}
	<section class="stack"><small>Selected</small><h2>{actions.name}</h2><p>{actions.size}</p></section>
	<Options />
	<section class="stack">
		<h3>Keys</h3>
		{#each KEYS as { key, text } (key)}<p class="keys"><kbd>{key}</kbd> {text}</p>{/each}
	</section>
{:else if hand.tool === 'select'}
	<section class="stack">
		<h2>Nothing selected</h2>
		<p>Click a part or a building to take all of it. Click it again for less, down to one block. Drag on the ground to take a group.</p>
		<button class="btn" onclick={actions.selectAll}>Select everything</button>
		{#if hasOneLevel}<button class="btn" onclick={actions.selectLevel}>Select this level</button>{/if}
	</section>
	<Checklist />
{:else if hand.tool === 'erase'}
	<section class="stack">
		<h2>Erase</h2>
		<p>Red shows what goes away.</p>
		<p class="mute">Shortcut: a right click takes out one block with any tool.</p>
	</section>
{:else}
	<section class="stack">
		<h2>Free move</h2>
		<p>Nothing here changes your base.</p>
		{#each MOUSE as { keys, text } (text)}<p class="keys">{@render caps(keys)}<span>{text}</span></p>{/each}
	</section>
	<section class="stack">
		<h3>With any tool</h3>
		{#each ALWAYS as { keys, text } (text)}<p class="keys">{@render caps(keys)}<span>{text}</span></p>{/each}
	</section>
	<section class="stack">
		<h3>Fly with the keys</h3>
		{#each FLY_KEYS as { keys, text } (text)}<p class="keys">{@render caps(keys)}<span>{text}</span></p>{/each}
	</section>
{/if}

<style>
	small {
		font: 400 0.875rem/1.2 var(--body);
		color: var(--mute);
	}

	kbd {
		padding: 0 0.3rem;
		border: 1px solid var(--mute);
		border-radius: 3px;
		color: var(--mute);
		font: 600 0.8rem/1.4 var(--head);
	}

	h3 {
		font-size: 1.05rem;
		color: var(--mute);
	}

	.held {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr);
		align-items: center;
		gap: 0.75rem;
		padding: 0.7rem;
		border-radius: var(--corner);
		background: var(--soft);
	}

	.held h2 {
		margin-bottom: 0.5rem;
		font-size: 1.35rem;
	}

	.held__buttons {
		display: flex;
		gap: 0.35rem;
	}

	.held .btn {
		gap: 0.3rem;
		padding: 0.25rem 0.45rem;
	}

	.keys {
		display: flex;
		align-items: baseline;
		gap: 0.5rem;
		font-size: 0.95rem;
	}

	.keys__caps {
		display: flex;
		flex: none;
		gap: 0.2rem;
	}
</style>
