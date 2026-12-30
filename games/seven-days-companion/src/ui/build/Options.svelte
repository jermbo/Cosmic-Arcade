<script lang="ts">
	// All choices about the part, for the panel on a wide screen and for the list of parts on a phone.
	import { PATH_EDGES } from '../../engine/path.ts';
	import { actions } from '../../state/build/actions.svelte.ts';
	import { hand } from '../../state/build/hand.svelte.ts';
	import { lines } from '../../state/build/lines.svelte.ts';
	import Icon from '../parts/Icon.svelte';
	import Choice from './Choice.svelte';
	import { options, SLOPES, STILTS, TORCHES, WIDTHS, WINDOWS } from './options.ts';

	const materials = $derived(options.materials);
	/** Open from the start when one of these is on, so nothing happens without the player seeing why. */
	const hasMore = $derived(actions.later !== null || actions.mirror.x || actions.mirror.y);
	const stronger = $derived(materials.filter(({ value }) => value > actions.material));
</script>

{#if options.hasSlope && !lines.isAdding}
	<section class="options__group"><h3>The next piece</h3><Choice label="The next piece" options={SLOPES} value={hand.slope} choose={(slope) => (hand.slope = slope)} /></section>
{/if}
{#if options.canHaveLegs}
	<section class="options__group"><h3>Stands on</h3><Choice label="Stands on" options={STILTS} value={actions.stilts} choose={actions.setStilts} /></section>
{/if}
{#if options.styles}
	<Choice label="Style" options={options.styles} value={actions.style} choose={actions.setStyle} />
{/if}
{#if options.canHaveWindows}
	<section class="options__group"><h3>Windows and torches</h3><Choice label="Windows" options={WINDOWS} value={actions.windows} choose={actions.setWindows} /><Choice label="Torches" options={TORCHES} value={actions.hasTorches} choose={actions.setTorches} /></section>
{/if}
{#if options.isWay}
	<Choice label="Width" options={WIDTHS} value={actions.rampWidth} choose={actions.setRampWidth} />
	<section class="options__group"><h3>Sides</h3><Choice label="Sides" options={PATH_EDGES} value={actions.edge} choose={actions.setEdge} /></section>
{/if}
{#if options.isBlock}
	<Choice label="What a drag makes" options={[{ value: false, label: 'Filled', icon: 'fill' }, { value: true, label: 'Only the edge', icon: 'walls' }]} value={actions.isHollow} choose={actions.setHollow} />
{/if}
{#if !options.isFitting}<section class="options__group">
	<h3>Material</h3>
	<Choice label="Material" options={materials} value={actions.material} choose={(material) => actions.useMaterials(material, actions.later)} />
</section>{/if}
<button class="options__switch" role="switch" aria-checked={hand.hasAutoPillars} onclick={() => (hand.hasAutoPillars = !hand.hasAutoPillars)}>
	<i>{#if hand.hasAutoPillars}<Icon name="check" size={16} />{/if}</i><span>Pillars where needed<small>So nothing falls</small></span>
</button>
<details class="options__more" open={hasMore}>
	<summary>Upgrade and mirror</summary>
	<div class="options__group">
		{#if stronger.length && !options.isFitting}
			<label class="options__later">
				Upgrade later to
				<select class="field" value={actions.later ?? ''} onchange={(event) => actions.useMaterials(actions.material, event.currentTarget.value === '' ? null : Number(event.currentTarget.value))}>
					<option value="">No upgrade</option>
					{#each stronger as { value, label } (value)}<option {value}>{label}</option>{/each}
				</select>
			</label>
		{/if}
		<div class="options__pair">
			<button class="btn" aria-pressed={actions.mirror.x} onclick={() => actions.flipMirror('x')}><Icon name="mirror-x" />Left, right</button>
			<button class="btn" aria-pressed={actions.mirror.y} onclick={() => actions.flipMirror('y')}><Icon name="mirror-y" />Front, back</button>
		</div>
	</div>
</details>

<style>
	h3 {
		font-size: 1.05rem;
		color: var(--mute);
	}

	.options__group {
		display: grid;
		gap: 0.4rem;
	}

	.options__more summary {
		min-height: 44px;
		padding: 0.6rem 0;
		font: 600 1.1rem/1.4 var(--head);
		cursor: pointer;
	}

	.options__later {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr);
		align-items: center;
		gap: 0.6rem;
		color: var(--mute);
		font-size: 0.95rem;
	}

	.options__pair {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 0.35rem;
	}

	.options__pair .btn {
		padding-inline: 0.4rem;
	}

	.options__switch {
		display: flex;
		align-items: center;
		gap: 0.6rem;
		min-height: 48px;
		padding: 0;
		border: 0;
		background: none;
		color: inherit;
		font: 600 1.1rem/1.15 var(--head);
		text-align: left;
		cursor: pointer;
	}

	.options__switch small {
		display: block;
		font: 400 0.875rem/1.2 var(--body);
		color: var(--mute);
	}

	.options__switch i {
		flex: none;
		display: grid;
		place-items: center;
		width: 24px;
		height: 24px;
		border: 2px solid var(--mute);
		border-radius: 3px;
	}

	.options__switch[aria-checked='true'] i {
		border-color: var(--ink);
		background: var(--ink);
		color: var(--panel);
	}
</style>
