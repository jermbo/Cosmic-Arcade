<script lang="ts">
	// Free building: the base in 3D or on the plan, the tools, and what the player asked to see on top of it.
	import { indexOf, layerName } from '../../engine/grid.ts';
	import { tiltName } from '../../engine/orient.ts';
	import type { MapPicture } from '../../map/map-painter.ts';
	import type { ModelPicture } from '../../scene/base-scene.ts';
	import { analysis } from '../../state/analysis.svelte.ts';
	import { building } from '../../state/building.svelte.ts';
	import { store } from '../../state/designs.svelte.ts';
	import { drawing } from '../../state/drawing.svelte.ts';
	import { look } from '../../state/look.svelte.ts';
	import { pathing } from '../../state/pathing.svelte.ts';
	import { router } from '../../state/router.svelte.ts';
	import { settings } from '../../state/settings.svelte.ts';
	import { versions } from '../../state/versions.svelte.ts';
	import { planCamera, workspace } from '../../state/workspace.svelte.ts';
	import type { Tool } from '../../state/workspace.svelte.ts';
	import { zombies } from '../../state/zombies.svelte.ts';
	import BrushPanel from '../panels/BrushPanel.svelte';
	import CheckPanel from '../panels/CheckPanel.svelte';
	import CostPanel from '../panels/CostPanel.svelte';
	import HandBar from '../panels/HandBar.svelte';
	import LayerControl from '../panels/LayerControl.svelte';
	import PathActions from '../panels/PathActions.svelte';
	import ShowMenu from '../panels/ShowMenu.svelte';
	import Bench from '../parts/Bench.svelte';
	import Icon from '../parts/Icon.svelte';
	import type { IconName } from '../parts/icons.ts';
	import MapView from '../parts/MapView.svelte';
	import ModelView from '../parts/ModelView.svelte';
	import ShapeIcon from '../parts/ShapeIcon.svelte';
	import Sheet from '../parts/Sheet.svelte';
	import { mainLine } from '../route-lines.ts';
	import { rangesOf } from '../ranges.ts';
	import { verdictOf } from '../verdict.ts';
	import { kindName } from '../words.ts';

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
		const { kind, material, brush } = workspace;
		if (kind.type !== 'block') return kindName(kind);
		const lies = tiltName(brush.cell);
		return `${settings.data.materials[material].name} ${kindName(kind).toLowerCase()}${lies && `, ${lies}`}`;
	});
	/** The text for the second corner is on the view, so the base does not move between the two taps. */
	const asksForCorner = $derived(workspace.corner !== null && workspace.tool !== 'select');
	const hasHandBar = $derived(Boolean(workspace.placing || workspace.selection || workspace.tool === 'select' || workspace.tool === 'path' || workspace.tool === 'wrap'));
	/** While a part is in the hand, its own buttons take the place of the tools. */
	const isHolding = $derived(Boolean(workspace.placing || workspace.selection));
	const report = $derived(workspace.showsRoute ? zombies.report : null);
	const difference = $derived(workspace.showsGrowth ? versions.difference : null);
	/** What the player asked to see: what is new, and the blocks that must break. */
	const frames = $derived([
		...(difference ? [...difference.added.map((index) => ({ index, color: look.palette.newRoute })), ...difference.upgraded.map((index) => ({ index, color: look.palette.safe }))] : []),
		...(report?.shortcut?.breaks.map((index) => ({ index, color: look.palette.close })) ?? []),
		...(analysis.shownSupport?.breaks.map((index) => ({ index, color: look.palette.falls })) ?? []),
	]);
	const routeText = $derived.by(() => {
		const main = report?.routes[0];
		if (!main) return zombies.isSearching ? 'Looking…' : 'No route';
		if (!main.arrives) return 'No way in';
		if (main.breaks.length) return `They break ${main.breaks.length}`;
		return report?.shortcut ? `${Math.max(0, Math.floor(report.shortcut.spare))} to spare` : `${main.cells.length - 1} steps`;
	});
	const growthText = $derived.by(() => {
		if (!difference) return '';
		const { added, upgraded, removed } = difference;
		const parts = [added.length && `${added.length} new`, upgraded.length && `${upgraded.length} stronger`, removed.length && `${removed.length} gone`].filter(Boolean);
		return parts.join(', ') || 'No change';
	});
	const ranges = $derived(workspace.showsRanges ? rangesOf(drawing.grid, settings.data) : []);
	const holds = $derived(workspace.showsStability ? analysis.stability?.holds : null);

	const map = $derived<MapPicture>({
		grid: drawing.grid,
		layer: workspace.layer,
		stage: workspace.stage,
		materials: settings.data.materials,
		palette: look.palette,
		holds,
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
		showsLayerGrid: workspace.holdsLevel,
		holds,
		showsStability: workspace.showsStability,
		paint: new Map(frames.map(({ index, color }) => [index, color])),
		routes: mainLine(report),
		player: report?.goal ?? null,
		walk: report?.routes[0].cells,
		ghosts: [
			...(difference?.removed.map((index) => ({ index, color: look.palette.falls })) ?? []),
			// Without a second point there is no path yet, so the first point gets a mark.
			...(workspace.tool === 'path' && !pathing.plan ? pathing.points.map(({ x, y, z }) => ({ index: indexOf(store.open.grid.size, x, y, z), color: look.palette.select })) : []),
		],
		planned: drawing.ghost?.cells,
		ranges,
	});

	function stopAsking() {
		zombies.tool = 'look';
		workspace.showsRoute = false;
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
			zombies.tool = 'look';
		} else if (key === 'r') workspace.turnRight();
		else if (key === 't') workspace.tip();
		else if (key === '[') workspace.layer -= 1;
		else if (key === ']') workspace.layer += 1;
		else if (/^[1-8]$/.test(key)) workspace.tool = TOOLS[Number(key) - 1].tool;
	}
</script>

<svelte:window onkeydown={useKey} />

{#snippet tools()}
	<div class="tools" role="group" aria-label="Tool">
		{#each TOOLS as { tool, name, icon } (tool)}
			<button class="tools__button" aria-pressed={workspace.tool === tool} onclick={() => (workspace.tool = tool)}><Icon name={icon} />{name}</button>
		{/each}
	</div>
{/snippet}

{#snippet ways()}
	<button class="btn btn--icon" onclick={() => workspace.turnRight()} aria-label="Turn" title="Turn (R)"><Icon name="turn" /></button>
	<button class="btn btn--icon" disabled={!workspace.canTip} onclick={() => workspace.tip()} aria-label="Tip it over" title="Tip it over (T)"><Icon name="tip" /></button>
	<button class="btn btn--icon" disabled={!store.canUndo} onclick={() => store.undo()} aria-label="Undo"><Icon name="undo" /></button>
	<button class="btn btn--icon" disabled={!store.canRedo} onclick={() => store.redo()} aria-label="Redo"><Icon name="redo" /></button>
{/snippet}

{#snippet corner()}
	<div class="corner">
		<div class="corner__line">
			<ShowMenu />
			<button class="btn" onclick={() => router.go('test')}><Icon name="zombies" />Test</button>
		</div>
		{#if zombies.placesSpot}
			<div class="ask" role="status"><p>Tap the floor where you stand on horde night.</p><button class="btn" onclick={stopAsking}>Cancel</button></div>
		{:else if asksForCorner}
			<div class="ask" role="status"><p>Now tap the other corner.</p><button class="btn" onclick={() => (workspace.corner = null)}>Cancel</button></div>
		{:else}
			<div class="facts" aria-live="polite">
				{#if workspace.showsStability}<button class="fact verdict--{verdict.look}" onclick={() => router.openSheet('check')}>{verdict.short}</button>{/if}
				{#if workspace.showsRoute}<button class="fact" onclick={() => router.go('test')}>{routeText}</button>{/if}
				{#if difference}<span class="fact">{growthText}</span>{/if}
			</div>
		{/if}
	</div>
{/snippet}

{#snippet mapView()}
	<MapView picture={map} roomOnTop={54} camera={planCamera} label="Plan of level {layerName(workspace.layer)}. Arrow keys move, Enter places, Delete erases." tap={drawing.tap} hover={drawing.hover} draw={{ press: drawing.press, drag: drawing.drag, release: () => drawing.release() }}>
		<LayerControl />
	</MapView>
{/snippet}

{#snippet modelView()}
	<ModelView picture={model} frameKey={store.open.id} tap={building.tap} erase={building.erase} point={building.point} aim={building.aim}>
		<button class="btn hold" aria-pressed={workspace.holdsLevel} onclick={() => (workspace.holdsLevel = !workspace.holdsLevel)}><Icon name="level" />Hold level</button>
		{#if workspace.view !== 'both'}<LayerControl />{/if}
	</ModelView>
{/snippet}

<Bench map={mapView} model={modelView} {corner}>
	{#snippet strip()}
		<div class="strip">
			<span class="strip__brush"><ShapeIcon cell={workspace.brush.cell} size={40} />{brushName}</span>
			{@render tools()}
			<div class="row">{@render ways()}</div>
		</div>
	{/snippet}
	{#snippet panel()}
		<div class="panel">
			{#if hasHandBar}<div class="panel__hand"><HandBar /></div>{/if}
			<BrushPanel />
		</div>
	{/snippet}
	{#snippet dock()}
		{#if hasHandBar}<HandBar />{/if}
		<div class="dock" hidden={isHolding}>
			<div class="dock__brush">
				<button class="btn dock__chip" onclick={() => router.openSheet('brush')} aria-label="{brushName}. Choose another one."><ShapeIcon cell={workspace.brush.cell} size={36} /><span>{brushName}</span></button>
				{@render ways()}
			</div>
			{#if workspace.tool === 'path' && pathing.points.length}<PathActions />{:else}{@render tools()}{/if}
		</div>
	{/snippet}
</Bench>

{#if router.sheet === 'brush' && !look.isWide}
	<Sheet title="Blocks"><BrushPanel done={router.closeSheet} /></Sheet>
{:else if router.sheet === 'check'}
	<Sheet title="Check and cost">
		<div class="panel">
			<CheckPanel />
			<CostPanel />
		</div>
	</Sheet>
{/if}

<style>
	.panel {
		display: grid;
		gap: 1.6rem;
	}

	/* One row, so the base stays large. It scrolls when the screen is too narrow for all tools. */
	.tools {
		display: grid;
		grid-auto-flow: column;
		grid-auto-columns: minmax(44px, 1fr);
		gap: 2px;
		overflow-x: auto;
		scrollbar-width: none;
	}

	.tools__button {
		display: grid;
		justify-items: center;
		align-content: center;
		gap: 0.1rem;
		min-height: 50px;
		min-width: 0;
		padding: 0.25rem 0.1rem;
		border: 2px solid transparent;
		border-radius: var(--corner);
		background: var(--soft);
		font: 600 0.9375rem/1 var(--head);
		cursor: pointer;
	}

	.tools__button[aria-pressed='true'] {
		border-color: var(--stroke);
		background: var(--hi);
		color: var(--hi-ink);
	}

	.strip {
		display: flex;
		align-items: center;
		gap: 0.5rem 1.2rem;
	}

	.strip .tools {
		grid-auto-columns: 3.6rem;
		gap: 0.3rem;
	}

	.strip__brush {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		width: 14rem;
		font: 600 1.1rem/1.1 var(--head);
	}

	/* Stays in sight while the panel scrolls. */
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
		grid-template-columns: minmax(0, 1fr) repeat(4, auto);
		gap: 0.4rem;
	}

	.dock__chip {
		justify-content: flex-start;
		padding: 0 0.4rem 0 0.2rem;
		text-align: left;
	}

	.dock__chip span {
		overflow: hidden;
		display: -webkit-box;
		-webkit-box-orient: vertical;
		-webkit-line-clamp: 2;
		line-clamp: 2;
	}

	.corner {
		display: grid;
		gap: 0.4rem;
		justify-items: start;
	}

	.corner__line,
	.facts {
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem;
	}

	.corner__line :global(.btn) {
		min-height: 44px;
		padding-inline: 0.6rem;
	}

	.fact {
		min-height: 32px;
		padding: 0.3rem 0.55rem;
		border: var(--edge);
		border-radius: var(--corner);
		background: var(--panel);
		color: var(--ink);
		font: 600 1rem/1.1 var(--head);
	}

	button.fact {
		cursor: pointer;
	}

	.ask {
		display: grid;
		grid-template-columns: minmax(0, 13rem) auto;
		align-items: center;
		gap: 0.6rem;
		padding: 0.45rem 0.45rem 0.45rem 0.65rem;
		border: var(--edge);
		border-radius: var(--corner);
		background: var(--hi);
		color: var(--hi-ink);
		font: 600 1.1rem/1.15 var(--head);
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

	.hold {
		position: absolute;
		left: 3.9rem;
		bottom: 0.6rem;
		padding-inline: 0.6rem;
	}
</style>
