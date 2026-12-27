<script lang="ts">
	import { FITTINGS, SHAPES } from '../../config/blocks.ts';
	import { fittingOf, isBlock, isFitting } from '../../engine/cell.ts';
	import { GROUND, indexOf, spotOf } from '../../engine/grid.ts';
	import type { MapPicture } from '../../map/map-painter.ts';
	import type { ModelPicture, Picked } from '../../scene/base-scene.ts';
	import { analysis } from '../../state/analysis.svelte.ts';
	import { store } from '../../state/designs.svelte.ts';
	import { drawing } from '../../state/drawing.svelte.ts';
	import { look } from '../../state/look.svelte.ts';
	import { router } from '../../state/router.svelte.ts';
	import { pathing } from '../../state/pathing.svelte.ts';
	import { settings } from '../../state/settings.svelte.ts';
	import { planCamera, workspace } from '../../state/workspace.svelte.ts';
	import type { Tool } from '../../state/workspace.svelte.ts';
	import { zombies } from '../../state/zombies.svelte.ts';
	import BrushPanel from '../panels/BrushPanel.svelte';
	import CheckPanel from '../panels/CheckPanel.svelte';
	import CostPanel from '../panels/CostPanel.svelte';
	import HandBar from '../panels/HandBar.svelte';
	import LayerControl from '../panels/LayerControl.svelte';
	import PathActions from '../panels/PathActions.svelte';
	import PartsPanel from '../panels/PartsPanel.svelte';
	import Bench from '../parts/Bench.svelte';
	import CellIcon from '../parts/CellIcon.svelte';
	import Icon from '../parts/Icon.svelte';
	import type { IconName } from '../parts/icons.ts';
	import MapView from '../parts/MapView.svelte';
	import ModelView from '../parts/ModelView.svelte';
	import Sheet from '../parts/Sheet.svelte';
	import { mainLine } from '../route-lines.ts';
	import { rangesOf } from '../ranges.ts';
	import { verdictOf } from '../verdict.ts';

	const TOOLS: { tool: Tool; name: string; icon: IconName }[] = [
		{ tool: 'draw', name: 'Draw', icon: 'draw' },
		{ tool: 'fill', name: 'Fill', icon: 'fill' },
		{ tool: 'walls', name: 'Walls', icon: 'walls' },
		{ tool: 'erase', name: 'Erase', icon: 'erase' },
		{ tool: 'pick', name: 'Pick', icon: 'pick' },
		{ tool: 'select', name: 'Select', icon: 'select' },
		{ tool: 'path', name: 'Path', icon: 'path' },
		{ tool: 'wrap', name: 'Plates', icon: 'wrap' },
	];

	const verdict = $derived(verdictOf(analysis.stability));
	const brushName = $derived.by(() => {
		const { kind, material } = workspace;
		if (kind.type === 'fitting') return FITTINGS[kind.fitting].name;
		if (kind.type === 'earth') return 'Earth';
		return `${settings.data.materials[material].name} ${SHAPES[kind.shape].name.toLowerCase()}`;
	});
	const hasHandBar = $derived(Boolean(workspace.placing || workspace.selection || workspace.corner || workspace.tool === 'select' || workspace.tool === 'path' || workspace.tool === 'wrap'));
	/** While a part is in the hand, its own buttons take the place of the tools. */
	const isHolding = $derived(Boolean(workspace.placing || workspace.selection));
	const report = $derived(workspace.showsRoute ? zombies.report : null);
	/** What the player asked to see: the blocks that must break, or what is new since the last horde. */
	const frames = $derived([
		...(workspace.showsGrowth && analysis.growth
			? [...analysis.growth.added.map((index) => ({ index, color: look.palette.newRoute })), ...analysis.growth.upgraded.map((index) => ({ index, color: look.palette.safe }))]
			: []),
		...(report?.shortcut?.breaks.map((index) => ({ index, color: look.palette.close })) ?? []),
		...(analysis.shownSupport?.breaks.map((index) => ({ index, color: look.palette.falls })) ?? []),
	]);
	const removed = $derived(workspace.showsGrowth ? (analysis.growth?.removed ?? []) : []);
	const routeText = $derived.by(() => {
		if (!workspace.showsRoute) return 'Show route';
		if (store.stand === null) return 'Set a spot';
		const main = report?.routes[0];
		if (!main) return 'Looking…';
		if (!main.arrives) return 'No way in';
		if (main.breaks.length) return `They break ${main.breaks.length}`;
		return report?.shortcut ? `${Math.max(0, Math.floor(report.shortcut.spare))} to spare` : `${main.cells.length - 1} steps`;
	});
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
		frames,
		routes: mainLine(report),
		player: report?.goal ?? null,
		pathPoints: workspace.tool === 'path' ? pathing.points.map(({ x, y, z }) => indexOf(store.open.grid.size, x, y, z)) : [],
		pathWay: workspace.tool === 'path' ? pathing.plan?.way : [],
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
		paint: new Map(frames.map(({ index, color }) => [index, color])),
		routes: mainLine(report),
		player: report?.goal ?? null,
		walk: report?.routes[0].cells,
		ghosts: [
			...removed.map((index) => ({ index, color: look.palette.falls })),
			...[...(drawing.ghost?.cells ?? [])].filter(([, cell]) => isBlock(cell) || isFitting(cell)).map(([index, cell]) => ({ index, color: isBlock(cell) ? look.palette.select : FITTINGS[fittingOf(cell)].color })),
		],
		ranges,
	});

	/** With no place to walk to there is no route, so the chip helps to choose one. */
	function tapRoute() {
		if (workspace.showsRoute && store.stand === null) {
			zombies.askForSpot();
			router.go('zombies');
		} else workspace.showsRoute = !workspace.showsRoute;
	}

	/** A tap in 3D opens the layer of that block. With the path tool, it adds a point on top of it. */
	function useBlock({ index, isTop }: Picked) {
		const { x, y, z } = spotOf(store.open.grid.size, index);
		workspace.layer = workspace.tool === 'path' && isTop ? z + 1 : z;
		if (workspace.tool === 'path') pathing.tap({ x, y });
		else if (workspace.tool === 'wrap') drawing.wrap(index);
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
		else if (event.key === 'Escape') {
			workspace.cancel();
			pathing.clear();
		}
		else if (key === 'r') workspace.turnRight();
		else if (key === '[') workspace.layer -= 1;
		else if (key === ']') workspace.layer += 1;
		else if (/^[1-8]$/.test(key)) workspace.tool = TOOLS[Number(key) - 1].tool;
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

{#snippet chips()}
	<div class="chips">
		{#if !look.isWide}<button class="btn verdict--{verdict.look}" onclick={() => router.openSheet('check')}>{verdict.short}</button>{/if}
		<button class="btn" aria-pressed={workspace.showsRoute} disabled={workspace.tool === 'path' && store.stand !== null} onclick={tapRoute}>{routeText}</button>
		{#if look.isWide}
			<button class="btn" onclick={() => drawing.copyLayerUp()}>Copy layer up</button>
			<button class="btn" onclick={() => drawing.clearLayer()}>Clear layer</button>
		{/if}
	</div>
{/snippet}

{#snippet mapView()}
	<MapView picture={map} roomOnTop={54} camera={planCamera} label="Plan of layer {workspace.layer - GROUND + 1}. Arrow keys move, Enter places, Delete erases." tap={drawing.tap} hover={drawing.hover} draw={{ press: drawing.press, drag: drawing.drag, release: () => drawing.release() }}>
		{@render chips()}
		<LayerControl />
	</MapView>
{/snippet}

{#snippet modelView()}
	<ModelView picture={model} frameKey={store.open.id} pick={useBlock}>
		{#if !look.isWide}{@render chips()}{/if}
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
		<div class="dock" hidden={isHolding}>
			<div class="dock__brush">
				<button class="btn dock__chip" onclick={() => router.openSheet('brush')}><CellIcon cell={workspace.brush.cell} /><span>{brushName}</span></button>
				<button class="btn btn--icon" onclick={() => workspace.turnRight()} aria-label="Turn"><Icon name="turn" /></button>
				<button class="btn" onclick={() => router.openSheet('parts')}><Icon name="parts" />Parts</button>
			</div>
			{#if workspace.tool === 'path' && pathing.points.length}<PathActions />{:else}{@render tools(false)}{/if}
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

	/* One row, so the plan stays large. It scrolls when the screen is too narrow for all tools. */
	.tools {
		display: grid;
		grid-auto-flow: column;
		grid-auto-columns: minmax(44px, 1fr);
		gap: 2px;
		overflow-x: auto;
		scrollbar-width: none;
	}

	.tools--strip {
		display: flex;
		gap: 0.3rem;
		overflow: visible;
	}

	.tools__button {
		display: grid;
		justify-items: center;
		align-content: center;
		gap: 0.1rem;
		min-height: 50px;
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

	.chips {
		position: absolute;
		top: 0.6rem;
		left: 0.6rem;
		display: flex;
		gap: 0.4rem;
	}

	.chips .btn {
		padding-inline: 0.6rem;
	}

	/* A chip that cannot be tapped now still shows its number. */
	.chips .btn:disabled {
		opacity: 1;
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
