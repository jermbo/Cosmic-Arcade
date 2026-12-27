<script lang="ts">
	// What the brush draws: material, shape, fitting, and how.
	import { FITTINGS, SHAPES } from '../../config/blocks.ts';
	import { block, EMPTY, fitting } from '../../engine/cell.ts';
	import { settings } from '../../state/settings.svelte.ts';
	import { workspace } from '../../state/workspace.svelte.ts';
	import CellIcon from '../parts/CellIcon.svelte';
	import Icon from '../parts/Icon.svelte';
	import Stepper from '../parts/Stepper.svelte';
	import { TURN_NAMES } from '../words.ts';

	/** On a wide screen the names of the small buttons are only in a tooltip. */
	const { isStrip = false, done }: { isStrip?: boolean; done?: () => void } = $props();

	const GROUPS = [
		{ id: 'home', name: 'Home' },
		{ id: 'trap', name: 'Traps' },
		{ id: 'power', name: 'Power' },
	] as const;
	const { materials } = $derived(settings.data);
	const kind = $derived(workspace.kind);

	function chooseShape(shape: number) {
		workspace.kind = { type: 'block', shape };
		done?.();
	}
	function chooseFitting(id: string) {
		workspace.kind = { type: 'fitting', fitting: FITTINGS.findIndex((known) => known.id === id) };
		done?.();
	}
	function chooseEarth() {
		workspace.kind = { type: 'earth' };
		done?.();
	}
</script>

{#snippet choice(name: string, cell: number, isOn: boolean, choose: () => void)}
	<button class="choice" aria-pressed={isOn} onclick={choose} title={name} aria-label={name}>
		<CellIcon {cell} size={isStrip ? 26 : 32} />
		{#if !isStrip}<span>{name}</span>{/if}
	</button>
{/snippet}

{#snippet upgrade()}
	<label class="brush__group brush__upgrade">
		<span class="brush__name">Upgrade later to</span>
		<select class="field" value={workspace.upgradeTo ?? ''} onchange={(event) => (workspace.upgradeTo = event.currentTarget.value === '' ? null : Number(event.currentTarget.value))}>
			<option value="">No upgrade</option>
			{#each materials as material, position (material.name)}
				{#if position > workspace.material}<option value={position}>{material.name}</option>{/if}
			{/each}
		</select>
	</label>
{/snippet}

{#snippet how()}
	<div class="brush__group">
		<h3 class="brush__name">How</h3>
		<div class="row">
			<button class="btn" onclick={() => workspace.turnRight()}><Icon name="turn" />Faces {TURN_NAMES[workspace.turn]}</button>
			<Stepper label="Height" value={workspace.height} less={() => (workspace.height -= 1)} more={() => (workspace.height += 1)} canLess={workspace.height > 1} canMore={workspace.height < 16} />
			<button class="btn" aria-pressed={workspace.mirrorX} onclick={() => (workspace.mirrorX = !workspace.mirrorX)} title="Mirror left-right" aria-label="Mirror left-right"><Icon name="mirror-x" />{#if !isStrip}Mirror left-right{/if}</button>
			<button class="btn" aria-pressed={workspace.mirrorY} onclick={() => (workspace.mirrorY = !workspace.mirrorY)} title="Mirror front-back" aria-label="Mirror front-back"><Icon name="mirror-y" />{#if !isStrip}Mirror front-back{/if}</button>
		</div>
	</div>
{/snippet}

<!-- In the strip, the wide groups go in an order that fills two rows. -->
<div class={['brush', isStrip && 'brush--strip']}>
	<div class="brush__group">
		<h3 class="brush__name">Material</h3>
		<div class="brush__materials">
			{#each materials as material, position (material.name)}
				<button class="btn" aria-pressed={workspace.material === position && kind.type === 'block'} onclick={() => {
					workspace.material = position;
					if (kind.type !== 'block') workspace.kind = { type: 'block', shape: 0 };
				}}>
					<span class="brush__swatch" style:background={material.color}></span>{material.name}
				</button>
			{/each}
		</div>
	</div>

	{#if isStrip}{@render how()}{:else}{@render upgrade()}{/if}

	<div class="brush__group">
		<h3 class="brush__name">Shape</h3>
		<div class="brush__grid">
			{#each SHAPES as shape, position (shape.name)}
				{@render choice(shape.name, block(workspace.material, position), kind.type === 'block' && kind.shape === position, () => chooseShape(position))}
			{/each}
			{@render choice('Earth', EMPTY, kind.type === 'earth', chooseEarth)}
		</div>
	</div>

	{#each GROUPS as group (group.id)}
		<div class="brush__group">
			<h3 class="brush__name">{group.name}</h3>
			<div class="brush__grid">
				{#each FITTINGS as known, position (known.id)}
					{#if known.group === group.id}
						{@render choice(known.name, fitting(position), kind.type === 'fitting' && kind.fitting === position, () => chooseFitting(known.id))}
					{/if}
				{/each}
			</div>
		</div>
	{/each}

	{#if isStrip}{@render upgrade()}{:else}{@render how()}{/if}
</div>

<style>
	.brush {
		display: grid;
		gap: 1.1rem;
	}

	/* The groups flow in the strip of the screen, next to the tools. */
	.brush--strip {
		display: contents;
	}

	.brush__group {
		display: grid;
		gap: 0.35rem;
	}

	.brush--strip .brush__group {
		gap: 0.2rem;
	}

	.brush__name {
		font: 600 0.9375rem/1.1 var(--head);
		color: var(--mute);
	}

	.brush__upgrade {
		max-width: 16rem;
	}

	.brush__materials {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(9rem, 1fr));
		gap: 0.5rem;
	}

	.brush__materials .btn {
		justify-content: flex-start;
	}

	.brush--strip .brush__materials {
		display: flex;
	}

	.brush__swatch {
		width: 1rem;
		height: 1rem;
		border: 1.5px solid #14100f;
	}

	.brush__grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(5.2rem, 1fr));
		gap: 0.4rem;
	}

	.brush--strip .brush__grid {
		display: flex;
		gap: 0.25rem;
	}

	.choice {
		display: grid;
		justify-items: center;
		align-content: center;
		gap: 0.3rem;
		min-height: 66px;
		padding: 0.35rem 0.15rem;
		border: 2px solid transparent;
		border-radius: var(--corner);
		background: var(--soft);
		font: 600 0.9375rem/1.05 var(--head);
		cursor: pointer;
	}

	.brush--strip .choice {
		width: 44px;
		min-height: 44px;
		padding: 0;
	}

	.choice[aria-pressed='true'] {
		border-color: var(--stroke);
		background: var(--hi);
		color: var(--hi-ink);
	}
</style>
