<script lang="ts">
	// What the player can take in the hand. Whole parts first, single blocks below.
	import { FITTINGS, SHAPES } from '../../config/blocks.ts';
	import { heldName, isSameHeld } from '../../engine/build/hand.ts';
	import type { Held } from '../../engine/build/hand.ts';
	import { readyParts } from '../../engine/parts.ts';
	import { actions } from '../../state/build/actions.svelte.ts';
	import { hand } from '../../state/build/hand.svelte.ts';
	import { settings } from '../../state/settings.svelte.ts';
	import { workspace } from '../../state/workspace.svelte.ts';
	import Icon from '../parts/Icon.svelte';
	import PartIcon from './PartIcon.svelte';

	/** `done` closes the sheet on a phone. */
	const { done }: { done?: () => void } = $props();

	const shapes = (group: string) => SHAPES.flatMap((shape, at): Held[] => (shape.group === group ? [{ kind: 'block', shape: at }] : []));
	const fittings = (group: string) => FITTINGS.flatMap((known, at): Held[] => (known.group === group ? [{ kind: 'block', fitting: at }] : []));
	const PARTS: Held[] = [{ kind: 'room' }, { kind: 'wall' }, { kind: 'floor' }, { kind: 'ramp' }, { kind: 'roof' }, { kind: 'pillar' }, { kind: 'fence' }, { kind: 'door' }, { kind: 'window' }, { kind: 'ladder' }, { kind: 'pit' }];
	const BLOCKS = [
		{ name: 'Blocks', all: shapes('basic') },
		{ name: 'Ramps and stairs', all: [...shapes('ramps'), ...shapes('stairs')] },
		{ name: 'Poles', all: shapes('poles') },
		{ name: 'Walls, bars and windows', all: shapes('walls') },
		{ name: 'Doors and home', all: fittings('home') },
		{ name: 'Traps', all: fittings('trap') },
		{ name: 'Power', all: fittings('power') },
		{ name: 'Earth and plates', all: [{ kind: 'earth' }, { kind: 'plates' }] as Held[] },
	];
	const ready = $derived(readyParts(workspace.material).map((part): Held => ({ kind: 'saved', part })));
	const own = $derived(settings.parts.map((part) => ({ part, held: { kind: 'saved', part } as Held })));
	const isHeld = (one: Held) => hand.tool === 'build' && isSameHeld(one, hand.held);

	function take(one: Held) {
		actions.take(one);
		done?.();
	}
</script>

{#snippet tile(one: Held, size: number)}
	<button class="library__one" aria-pressed={isHeld(one)} onclick={() => take(one)}><PartIcon held={one} {size} /><span>{heldName(one)}</span></button>
{/snippet}

<div class="library">
	<section>
		<h3>Parts</h3>
		<div class="library__grid">{#each PARTS as one (one.kind)}{@render tile(one, 62)}{/each}</div>
	</section>
	{#if own.length}
		<section>
			<h3>Your own parts</h3>
			<div class="library__grid">
				{#each own as { part, held } (part)}
					<div class="library__own">{@render tile(held, 56)}<button class="library__delete" onclick={() => settings.removePart(part)} aria-label="Delete {part.name}"><Icon name="trash" size={18} /></button></div>
				{/each}
			</div>
		</section>
	{/if}
	<details>
		<summary>Single blocks, traps and power</summary>
		{#each BLOCKS as { name, all } (name)}
			<section>
				<h3>{name}</h3>
				<div class="library__grid">{#each all as one (heldName(one))}{@render tile(one, 40)}{/each}</div>
			</section>
		{/each}
	</details>
	<details>
		<summary>Ready parts</summary>
		<div class="library__grid">{#each ready as one (heldName(one))}{@render tile(one, 56)}{/each}</div>
		<p class="mute">To save your own, select a piece of the base and choose Save as part.</p>
	</details>
</div>

<style>
	.library {
		display: grid;
		gap: 1rem;
	}

	summary {
		min-height: 44px;
		padding: 0.6rem 0;
		font: 600 1.1rem/1.4 var(--head);
		cursor: pointer;
	}

	details section {
		margin-bottom: 1rem;
	}

	details .mute {
		margin-top: 0.6rem;
		font-size: 0.95rem;
	}

	h3 {
		margin-bottom: 0.4rem;
		font-size: 1.05rem;
		color: var(--mute);
	}

	.library__grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(5rem, 1fr));
		gap: 0.35rem;
	}

	.library__one {
		display: grid;
		justify-items: center;
		align-content: center;
		gap: 0.1rem;
		width: 100%;
		min-height: 74px;
		padding: 0.25rem;
		border: 2px solid transparent;
		border-radius: var(--corner);
		background: var(--soft);
		font: 600 0.95rem/1.05 var(--head);
		text-align: center;
		cursor: pointer;
	}

	.library__one:hover {
		border-color: var(--mute);
	}

	.library__one[aria-pressed='true'] {
		border-color: var(--hi);
		box-shadow: inset 0 0 0 2px var(--hi);
	}

	:global([data-mood='day']) .library__one[aria-pressed='true'] {
		border-color: var(--ink);
		background: var(--hi);
	}

	.library__own {
		display: grid;
	}

	.library__delete {
		display: grid;
		place-items: center;
		min-height: 40px;
		border: 0;
		background: none;
		cursor: pointer;
	}
</style>
