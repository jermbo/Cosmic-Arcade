<script module lang="ts">
	/** Stays when the sheet closes and opens again. */
	let tab = $state<'shapes' | 'fittings' | 'parts'>('shapes');
</script>

<script lang="ts">
	// What the player builds with: a shape in a material, a fitting, or a ready part.
	import { FITTINGS, SHAPES } from '../../config/blocks.ts';
	import type { Fitting, ShapeGroup } from '../../config/blocks.ts';
	import { block, EMPTY, fitting } from '../../engine/cell.ts';
	import { layerName } from '../../engine/grid.ts';
	import { drawing } from '../../state/drawing.svelte.ts';
	import { settings } from '../../state/settings.svelte.ts';
	import { MAX_HEIGHT, workspace } from '../../state/workspace.svelte.ts';
	import type { BrushKind } from '../../state/workspace.svelte.ts';
	import Icon from '../parts/Icon.svelte';
	import Segments from '../parts/Segments.svelte';
	import ShapeIcon from '../parts/ShapeIcon.svelte';
	import Stepper from '../parts/Stepper.svelte';
	import { kindName, TURN_NAMES } from '../words.ts';
	import PartsPanel from './PartsPanel.svelte';

	/** `done` closes the sheet on a phone. */
	const { done }: { done?: () => void } = $props();

	const TABS = [
		{ value: 'shapes', label: 'Shapes' },
		{ value: 'fittings', label: 'Fittings' },
		{ value: 'parts', label: 'Parts' },
	] as const;
	const SHAPE_GROUPS: { id: ShapeGroup; name: string }[] = [
		{ id: 'basic', name: 'Basic' },
		{ id: 'ramps', name: 'Ramps' },
		{ id: 'stairs', name: 'Stairs' },
		{ id: 'poles', name: 'Poles' },
		{ id: 'walls', name: 'Walls' },
	];
	const FITTING_GROUPS: { id: Fitting['group']; name: string }[] = [
		{ id: 'home', name: 'Home' },
		{ id: 'trap', name: 'Traps' },
		{ id: 'power', name: 'Power' },
	];
	const { materials } = $derived(settings.data);
	const kind = $derived(workspace.kind);

	const groups = $derived.by((): { name: string; kinds: BrushKind[] }[] => {
		const shapes = SHAPE_GROUPS.map(({ id, name }) => ({ name, kinds: SHAPES.flatMap((shape, position): BrushKind[] => (shape.group === id ? [{ type: 'block', shape: position }] : [])) }));
		const fittings = FITTING_GROUPS.map(({ id, name }) => ({ name, kinds: FITTINGS.flatMap((known, position): BrushKind[] => (known.group === id ? [{ type: 'fitting', fitting: position }] : [])) }));
		const used = { name: 'Used last', kinds: workspace.recent };
		return [...(workspace.recent.length > 1 ? [used] : []), ...(tab === 'shapes' ? [...shapes, { name: 'Ground', kinds: [{ type: 'earth' } as const] }] : fittings)];
	});

	function cellOf(shown: BrushKind): number {
		if (shown.type === 'earth') return EMPTY;
		return shown.type === 'fitting' ? fitting(shown.fitting) : block(workspace.material, shown.shape);
	}

	const isChosen = (shown: BrushKind): boolean => JSON.stringify(shown) === JSON.stringify(kind);

	function choose(next: BrushKind) {
		workspace.kind = next;
		done?.();
	}

	function chooseMaterial(material: number) {
		workspace.material = material;
		if (kind.type !== 'block') workspace.kind = { type: 'block', shape: 0 };
	}

	function changeLevel(change: () => void) {
		change();
		done?.();
	}
</script>

<div class="brush">
	<div class="brush__group">
		<h3 class="brush__name">Material</h3>
		<div class="brush__materials">
			{#each materials as material, position (material.name)}
				<button class="btn" aria-pressed={workspace.material === position && kind.type === 'block'} onclick={() => chooseMaterial(position)}>
					<span class="brush__swatch" style:background={material.color}></span>{material.name}
				</button>
			{/each}
		</div>
	</div>

	<Segments label="What to build with" value={tab} options={[...TABS]} choose={(next) => (tab = next)} />

	{#if tab === 'parts'}
		<PartsPanel />
	{:else}
		{#each groups as { name, kinds } (name)}
			<div class="brush__group">
				<h3 class="brush__name">{name}</h3>
				<div class="brush__grid">
					{#each kinds as shown (JSON.stringify(shown))}
						<button class="choice" aria-pressed={isChosen(shown)} onclick={() => choose(shown)}><ShapeIcon cell={cellOf(shown)} size={42} /><span>{kindName(shown)}</span></button>
					{/each}
				</div>
			</div>
		{/each}
	{/if}

	<div class="brush__group">
		<h3 class="brush__name">How it goes down</h3>
		<div class="row">
			<button class="btn" onclick={() => workspace.turnRight()}><Icon name="turn" />Faces {TURN_NAMES[workspace.turn]}</button>
			<Stepper label="Height" value={workspace.height} less={() => (workspace.height -= 1)} more={() => (workspace.height += 1)} canLess={workspace.height > 1} canMore={workspace.height < MAX_HEIGHT} />
			<button class="btn" aria-pressed={workspace.mirrorX} onclick={() => (workspace.mirrorX = !workspace.mirrorX)}><Icon name="mirror-x" />Mirror left-right</button>
			<button class="btn" aria-pressed={workspace.mirrorY} onclick={() => (workspace.mirrorY = !workspace.mirrorY)}><Icon name="mirror-y" />Mirror front-back</button>
		</div>
	</div>

	<label class="brush__group">
		<span class="brush__name">Upgrade later to</span>
		<select class="field" value={workspace.upgradeTo ?? ''} onchange={(event) => (workspace.upgradeTo = event.currentTarget.value === '' ? null : Number(event.currentTarget.value))}>
			<option value="">No upgrade</option>
			{#each materials as material, position (material.name)}
				{#if position > workspace.material}<option value={position}>{material.name}</option>{/if}
			{/each}
		</select>
	</label>

	<div class="brush__group">
		<h3 class="brush__name">Level {layerName(workspace.layer)}</h3>
		<div class="row">
			<button class="btn" onclick={() => changeLevel(() => drawing.copyLayerUp())}><Icon name="copy" />Copy it up</button>
			<button class="btn" onclick={() => changeLevel(() => drawing.clearLayer())}><Icon name="trash" />Clear it</button>
		</div>
	</div>
</div>

<style>
	.brush {
		display: grid;
		gap: 1.1rem;
	}

	.brush__group {
		display: grid;
		gap: 0.35rem;
	}

	.brush__name {
		font: 600 0.9375rem/1.1 var(--head);
		color: var(--mute);
	}

	.brush__materials {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(8.2rem, 1fr));
		gap: 0.5rem;
	}

	.brush__materials .btn {
		justify-content: flex-start;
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

	.choice {
		display: grid;
		justify-items: center;
		align-content: center;
		gap: 0.15rem;
		min-height: 74px;
		padding: 0.25rem 0.15rem 0.35rem;
		border: 2px solid transparent;
		border-radius: var(--corner);
		background: var(--soft);
		font: 600 0.9375rem/1.05 var(--head);
		cursor: pointer;
	}

	.choice[aria-pressed='true'] {
		border-color: var(--stroke);
		background: var(--hi);
		color: var(--hi-ink);
	}
</style>
