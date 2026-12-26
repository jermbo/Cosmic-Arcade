<script lang="ts">
	import { FITTINGS, SHAPES } from '../../config/blocks.ts';
	import { fittingOf, isBlock, isFitting } from '../../engine/cell.ts';
	import { GROUND, spotOf } from '../../engine/grid.ts';
	import type { MapPicture } from '../../map/map-painter.ts';
	import type { ModelPicture, Picked } from '../../scene/base-scene.ts';
	import { analysis } from '../../state/analysis.svelte.ts';
	import { store } from '../../state/designs.svelte.ts';
	import { drawing } from '../../state/drawing.svelte.ts';
	import { look } from '../../state/look.svelte.ts';
	import { router } from '../../state/router.svelte.ts';
	import { settings } from '../../state/settings.svelte.ts';
	import { planCamera, workspace } from '../../state/workspace.svelte.ts';
	import type { Tool } from '../../state/workspace.svelte.ts';
	import BrushPanel from '../panels/BrushPanel.svelte';
	import CheckPanel from '../panels/CheckPanel.svelte';
	import CostPanel from '../panels/CostPanel.svelte';
	import HandBar from '../panels/HandBar.svelte';
	import LayerControl from '../panels/LayerControl.svelte';
	import PartsPanel from '../panels/PartsPanel.svelte';
	import Bench from '../parts/Bench.svelte';
	import CellIcon from '../parts/CellIcon.svelte';
	import Icon from '../parts/Icon.svelte';
	import type { IconName } from '../parts/icons.ts';
	import MapView from '../parts/MapView.svelte';
	import ModelView from '../parts/ModelView.svelte';
	import Sheet from '../parts/Sheet.svelte';
	import { rangesOf } from '../ranges.ts';
	import { verdictOf } from '../verdict.ts';

	const TOOLS: { tool: Tool; name: string; icon: IconName }[] = [
		{ tool: 'draw', name: 'Draw', icon: 'draw' },
		{ tool: 'fill', name: 'Fill', icon: 'fill' },
		{ tool: 'walls', name: 'Walls', icon: 'walls' },
		{ tool: 'erase', name: 'Erase', icon: 'erase' },
		{ tool: 'pick', name: 'Pick', icon: 'pick' },
		{ tool: 'select', name: 'Select', icon: 'select' },
	];

	const verdict = $derived(verdictOf(analysis.stability));
	const brushName = $derived.by(() => {
		const { kind, material } = workspace;
		if (kind.type === 'fitting') return FITTINGS[kind.fitting].name;
		if (kind.type === 'earth') return 'Earth';
		return `${settings.data.materials[material].name} ${SHAPES[kind.shape].name.toLowerCase()}`;
	});
	const hasHandBar = $derived(Boolean(workspace.placing || workspace.selection || workspace.corner || workspace.tool === 'select'));
	const weakFrames = $derived(analysis.shownSpot === null ? [] : [{ index: analysis.shownSpot, color: look.palette.falls }]);
	const ranges = $derived(rangesOf(drawing.grid, settings.data));

	const map = $derived<MapPicture>({
		grid: drawing.grid,
		layer: workspace.layer,
		stage: workspace.stage,
		materials: settings.data.materials,
		palette: look.palette,
		holds: analysis.stability?.holds,
		showsStability: workspace.showsStability,
		area: drawing.area,
		ghost: drawing.ghost,
		mirrorX: workspace.mirrorX,
		mirrorY: workspace.mirrorY,
		frames: weakFrames,
		ranges,
	});
	const model = $derived<ModelPicture>({
		grid: drawing.grid,
		stage: workspace.stage,
		materials: settings.data.materials,
		palette: look.palette,
		top: workspace.isCut ? workspace.layer : undefined,
		layer: workspace.layer,
		holds: analysis.stability?.holds,
		showsStability: workspace.showsStability,
		paint: new Map(weakFrames.map(({ index, color }) => [index, color])),
		ghosts: drawing.ghost ? [...drawing.ghost.cells].filter(([, cell]) => isBlock(cell) || isFitting(cell)).map(([index, cell]) => ({ index, color: isBlock(cell) ? look.palette.select : FITTINGS[fittingOf(cell)].color })) : [],
		ranges,
	});

	/** A tap in 3D opens the layer of that block. */
	function goToBlock({ index }: Picked) {
		workspace.layer = spotOf(store.open.grid.size, index).z;
	}

	const ARROWS: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

	function useKey(event: KeyboardEvent) {
		if (router.sheet || (event.target as HTMLElement).closest('input, select, textarea')) return;
		const key = event.key.toLowerCase();
		const isCommand = event.ctrlKey || event.metaKey;
		if (isCommand && key === 'z') {
			event.preventDefault();
			if (event.shiftKey) store.redo();
			else store.undo();
			return;
		}
		if (isCommand && key === 'y') {
			event.preventDefault();
			store.redo();
			return;
		}
		if (isCommand || event.altKey) return;
		const arrow = ARROWS[event.key];
		const isOnButton = (event.target as HTMLElement).closest('button, a');
		if (arrow) {
			event.preventDefault();
			drawing.moveCursor(...arrow);
		} else if (event.key === 'Enter' && !isOnButton) drawing.useCursor();
		else if (event.key === 'Delete' || event.key === 'Backspace') drawing.eraseCursor();
		else if (event.key === 'Escape') workspace.cancel();
		else if (key === 'r') workspace.turnRight();
		else if (key === '[') workspace.layer -= 1;
		else if (key === ']') workspace.layer += 1;
		else if (/^[1-6]$/.test(key)) workspace.tool = TOOLS[Number(key) - 1].tool;
	}
</script>

<svelte:window onkeydown={useKey} />

{#snippet tools(isStrip: boolean)}
	<div class={['tools', isStrip && 'tools--strip']} role="group" aria-label="Tool">
		{#each TOOLS as { tool, name, icon } (tool)}
			<button class="tools__button" aria-pressed={workspace.tool === tool} onclick={() => (workspace.tool = tool)}><Icon name={icon} />{name}</button>
		{/each}
	</div>
{/snippet}

{#snippet mapView()}
	<MapView picture={map} roomOnTop={look.isWide ? 0 : 54} camera={planCamera} label="Plan of layer {workspace.layer - GROUND + 1}. Arrow keys move, Enter places, Delete erases." tap={drawing.tap} hover={drawing.hover} draw={{ press: drawing.press, drag: drawing.drag, release: () => drawing.release() }}>
		{#if !look.isWide}
			<button class="btn verdict verdict--{verdict.look}" onclick={() => router.openSheet('check')}>{verdict.short}</button>
		{/if}
		<LayerControl />
	</MapView>
{/snippet}

{#snippet modelView()}
	<ModelView picture={model} frameKey={store.open.id} pick={goToBlock}>
		{#if !look.isWide}
			<button class="btn verdict verdict--{verdict.look}" onclick={() => router.openSheet('check')}>{verdict.short}</button>
		{/if}
		<div class="cut">
			<button class="btn" aria-pressed={workspace.isCut} onclick={() => (workspace.isCut = !workspace.isCut)}>Only up to layer {workspace.layer < GROUND ? workspace.layer - GROUND : workspace.layer - GROUND + 1}</button>
		</div>
		{#if !look.isWide}<LayerControl />{/if}
	</ModelView>
{/snippet}

<Bench map={mapView} model={modelView}>
	{#snippet strip()}
		<div class="strip">
			{@render tools(true)}
			<div class="row">
				<button class="btn" onclick={() => drawing.copyLayerUp()}>Copy layer up</button>
				<button class="btn" onclick={() => drawing.clearLayer()}>Clear layer</button>
			</div>
			<BrushPanel isStrip />
		</div>
	{/snippet}
	{#snippet panel()}
		<div class="panel">
			{#if hasHandBar}<div class="panel__hand"><HandBar /></div>{/if}
			<CheckPanel />
			<CostPanel />
			<PartsPanel />
		</div>
	{/snippet}
	{#snippet dock()}
		{#if hasHandBar}<HandBar />{/if}
		<div class="dock" hidden={Boolean(workspace.placing || workspace.selection)}>
			<div class="dock__brush">
				<button class="btn dock__chip" onclick={() => router.openSheet('brush')}><CellIcon cell={workspace.brush.cell} /><span>{brushName}</span></button>
				<button class="btn btn--icon" onclick={() => workspace.turnRight()} aria-label="Turn"><Icon name="turn" /></button>
				<button class="btn" onclick={() => router.openSheet('parts')}><Icon name="parts" />Parts</button>
			</div>
			{@render tools(false)}
		</div>
	{/snippet}
</Bench>

{#if !look.isWide && router.sheet === 'brush'}
	<Sheet title="Brush">
		<div class="sheet-brush">
			<BrushPanel />
			<div class="row">
				<button class="btn" onclick={() => { drawing.copyLayerUp(); router.closeSheet(); }}>Copy this layer up</button>
				<button class="btn" onclick={() => { drawing.clearLayer(); router.closeSheet(); }}>Clear this layer</button>
			</div>
		</div>
	</Sheet>
{:else if !look.isWide && router.sheet === 'check'}
	<Sheet title="Check and cost">
		<div class="panel">
			<CheckPanel />
			<CostPanel />
		</div>
	</Sheet>
{:else if !look.isWide && router.sheet === 'parts'}
	<Sheet title="Parts"><PartsPanel /></Sheet>
{/if}

<style>
	.panel {
		display: grid;
		gap: 1.6rem;
	}

	.sheet-brush {
		display: grid;
		gap: 1.1rem;
	}

	.tools {
		display: grid;
		grid-template-columns: repeat(6, minmax(0, 1fr));
		gap: 0.3rem;
	}

	.tools--strip {
		display: flex;
	}

	.tools__button {
		display: grid;
		justify-items: center;
		align-content: center;
		gap: 0.1rem;
		min-height: 52px;
		min-width: 3.4rem;
		padding: 0.25rem 0.1rem;
		border: 2px solid transparent;
		border-radius: var(--corner);
		background: var(--soft);
		font: 600 0.9375rem/1 var(--head);
		cursor: pointer;
	}

	.tools .tools__button {
		min-width: 0;
	}

	.tools--strip .tools__button {
		min-width: 3.4rem;
	}

	.tools__button[aria-pressed='true'] {
		border-color: var(--stroke);
		background: var(--hi);
		color: var(--hi-ink);
	}

	.strip {
		display: flex;
		flex-wrap: wrap;
		align-items: end;
		gap: 0.6rem 1rem;
	}

	/* Stays in sight, also when a part comes from the end of the panel. */
	.panel__hand {
		position: sticky;
		top: -1rem;
		z-index: 1;
		margin: -1rem -0.9rem 0;
		padding: 0.9rem;
		border-bottom: var(--edge);
		background: var(--soft);
	}

	.dock {
		display: grid;
		gap: 0.5rem;
	}

	:global(.hand) + .dock {
		margin-top: 0.5rem;
	}

	.dock__brush {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto auto;
		gap: 0.45rem;
	}

	.dock__chip {
		justify-content: flex-start;
	}

	.dock__chip span {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.verdict {
		position: absolute;
		top: 0.6rem;
		left: 0.6rem;
	}

	.verdict--danger {
		background: #e5352b;
		color: #fff;
	}

	.verdict--warn {
		background: #f5b915;
		color: #1c211b;
	}

	.verdict--safe {
		background: #1c6e3f;
		color: #fff;
	}

	.cut {
		position: absolute;
		left: 4rem;
		bottom: 0.6rem;
	}
</style>
