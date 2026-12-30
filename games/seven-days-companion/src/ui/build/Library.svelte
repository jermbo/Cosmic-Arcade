<script module lang="ts">
	type Tab = 'build' | 'fight' | 'furnish' | 'blocks';
	/** Stays open when the list goes away and comes back. */
	let tab = $state<Tab>('build');
</script>

<script lang="ts">
	// What the player can take in the hand, by what they want to do.
	import { FITTINGS, SHAPES } from '../../config/blocks.ts';
	import { heldName, isSameHeld } from '../../engine/build/hand.ts';
	import type { Held, HeldPart } from '../../engine/build/hand.ts';
	import { readyParts } from '../../engine/parts.ts';
	import { actions } from '../../state/build/actions.svelte.ts';
	import { hand } from '../../state/build/hand.svelte.ts';
	import { settings } from '../../state/settings.svelte.ts';
	import { workspace } from '../../state/workspace.svelte.ts';
	import Icon from '../parts/Icon.svelte';
	import Segments from '../parts/Segments.svelte';
	import PartIcon from './PartIcon.svelte';

	/** `done` closes the sheet on a phone. */
	const { done }: { done?: () => void } = $props();

	const shapes = (group: string) => SHAPES.flatMap((shape, at): Held[] => (shape.group === group ? [{ kind: 'block', shape: at }] : []));
	const fittings = (group: string) => FITTINGS.flatMap((known, at): Held[] => (known.group === group ? [{ kind: 'block', fitting: at }] : []));
	const part = (kind: HeldPart): Held => ({ kind });
	const things = (...ids: string[]) => ids.map((id): Held => ({ kind: 'block', fitting: FITTINGS.findIndex((known) => known.id === id) }));
	/** By what the player wants to do. */
	const TABS: { value: Tab; label: string; groups: { name: string; all: Held[]; size: number }[] }[] = [
		{ value: 'build', label: 'Build', groups: [
			{ name: 'Rooms', all: [part('room'), part('hall'), part('wall'), part('floor'), part('roof'), part('pit')], size: 62 },
			{ name: 'Ways up, and what holds it', all: [part('ramp'), part('ladder'), part('pillar')], size: 62 },
		] },
		{ value: 'fight', label: 'Fight', groups: [
			{ name: 'Where you stand', all: [part('stand'), part('fence'), part('window')], size: 62 },
			{ name: 'Traps', all: fittings('trap'), size: 48 },
			{ name: 'Power', all: fittings('power').filter((one) => !isSameHeld(one, things('light')[0])), size: 48 },
		] },
		{ value: 'furnish', label: 'Furnish', groups: [
			{ name: 'Doors, windows and light', all: [part('door'), part('window'), ...things('torch', 'light', 'hatch')], size: 54 },
			{ name: 'Home', all: things('land-claim', 'bed', 'storage'), size: 54 },
			{ name: 'Work', all: [...things('workstation'), ...fittings('work')], size: 54 },
			{ name: 'Look', all: fittings('look').filter((one) => !isSameHeld(one, things('torch')[0])), size: 54 },
		] },
		{ value: 'blocks', label: 'Blocks', groups: [
			{ name: 'Blocks', all: shapes('basic'), size: 40 },
			{ name: 'Ramps and stairs', all: [...shapes('ramps'), ...shapes('stairs')], size: 40 },
			{ name: 'Poles', all: shapes('poles'), size: 40 },
			{ name: 'Walls, bars and windows', all: shapes('walls'), size: 40 },
			{ name: 'Single doors and ladders', all: things('door', 'ladder'), size: 40 },
			{ name: 'Earth and plates', all: [{ kind: 'earth' }, { kind: 'plates' }], size: 40 },
		] },
	];
	const open = $derived(TABS.find(({ value }) => value === tab)!);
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
	<div class="library__tabs"><Segments label="What to build" value={tab} options={TABS} choose={(next) => (tab = next)} /></div>
	{#each open.groups as { name, all, size } (name)}
		<section>
			<h3>{name}</h3>
			<div class="library__grid">{#each all as one (JSON.stringify(one))}{@render tile(one, size)}{/each}</div>
		</section>
	{/each}
	{#if tab === 'build' && own.length}
		<section>
			<h3>Your own parts</h3>
			<div class="library__grid">
				{#each own as { part, held } (part)}
					<div class="library__own">{@render tile(held, 56)}<button class="library__delete" onclick={() => settings.removePart(part)} aria-label="Delete {part.name}"><Icon name="trash" size={18} /></button></div>
				{/each}
			</div>
		</section>
	{/if}
	{#if tab === 'build'}<details>
		<summary>Ready parts</summary>
		<div class="library__grid">{#each ready as one (heldName(one))}{@render tile(one, 56)}{/each}</div>
		<p class="mute">To save your own, select a piece of the base and choose Save as part.</p>
	</details>{/if}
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

	.library__tabs {
		display: grid;
	}

	.library__tabs :global(.segments) {
		box-shadow: none;
	}

	.library__tabs :global(.segments__button) {
		min-height: 44px;
		padding-inline: 0.3rem;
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
