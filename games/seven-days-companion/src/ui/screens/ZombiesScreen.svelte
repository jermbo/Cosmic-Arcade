<script lang="ts">
	import { isThing } from '../../engine/cell.ts';
	import { GROUND, indexOf, spotOf } from '../../engine/grid.ts';
	import type { Place } from '../../map/map-camera.ts';
	import type { MapPicture, RouteLine } from '../../map/map-painter.ts';
	import type { ModelPicture, Picked } from '../../scene/base-scene.ts';
	import { store } from '../../state/designs.svelte.ts';
	import { look } from '../../state/look.svelte.ts';
	import { router } from '../../state/router.svelte.ts';
	import { settings } from '../../state/settings.svelte.ts';
	import { planCamera, workspace } from '../../state/workspace.svelte.ts';
	import { zombies } from '../../state/zombies.svelte.ts';
	import type { RouteTool, ZombieMode } from '../../state/zombies.svelte.ts';
	import DamagePanel from '../panels/DamagePanel.svelte';
	import LayerControl from '../panels/LayerControl.svelte';
	import RoutesPanel from '../panels/RoutesPanel.svelte';
	import Bench from '../parts/Bench.svelte';
	import Icon from '../parts/Icon.svelte';
	import type { IconName } from '../parts/icons.ts';
	import MapView from '../parts/MapView.svelte';
	import ModelView from '../parts/ModelView.svelte';
	import Segments from '../parts/Segments.svelte';
	import Sheet from '../parts/Sheet.svelte';
	import { rangesOf } from '../ranges.ts';
	import { count } from '../words.ts';

	const TOOLS: { tool: RouteTool; name: string; icon: IconName }[] = [
		{ tool: 'look', name: 'Look', icon: 'eye' },
		{ tool: 'spot', name: 'I stand here', icon: 'person' },
		{ tool: 'take-out', name: 'Try without', icon: 'minus' },
		{ tool: 'add', name: 'Try a block', icon: 'plus' },
	];
	const MAX_FALL_LINES = 40;

	const report = $derived(zombies.report);
	const isRoutes = $derived(zombies.mode === 'routes');

	const routes = $derived.by((): RouteLine[] => {
		if (!isRoutes || !report) return [];
		const [main, ...sides] = report.routes;
		return [
			{ cells: main.cells, look: 'main' },
			...(zombies.changedReport ? [{ cells: zombies.changedReport.routes[0].cells, look: 'new' as const }] : []),
			...[...sides, ...report.others].map((route) => ({ cells: route.cells, look: 'other' as const })),
			...(report.wayBack ? [{ cells: report.wayBack.cells, look: 'back' as const }] : []),
		];
	});
	const attacked = $derived(isRoutes && report ? [...report.routes[0].breaks, ...report.attacks] : []);
	const changed = $derived(isRoutes ? [...zombies.changes.keys()] : []);
	const player = $derived(store.open.spot === null ? null : (report?.goal ?? store.open.spot));
	const ranges = $derived(rangesOf(zombies.grid, settings.data));

	const map = $derived<MapPicture>({
		grid: zombies.grid,
		layer: workspace.layer,
		stage: workspace.stage,
		materials: settings.data.materials,
		palette: look.palette,
		routes,
		landings: isRoutes ? report?.falls.map((fall) => fall.to) : [],
		player,
		frames: [
			...attacked.map((index) => ({ index, color: look.palette.falls })),
			...changed.map((index) => ({ index, color: look.palette.newRoute })),
			...(isRoutes ? [] : [...zombies.fell.map((index) => ({ index, color: look.palette.close })), ...zombies.broken.map((index) => ({ index, color: look.palette.falls }))]),
		],
		ranges,
	});
	const model = $derived<ModelPicture>({
		grid: zombies.grid,
		stage: workspace.stage,
		materials: settings.data.materials,
		palette: look.palette,
		paint: new Map(attacked.map((index) => [index, look.palette.falls])),
		ghosts: isRoutes
			? changed.filter((index) => !isThing(zombies.grid.cells[index])).map((index) => ({ index, color: look.palette.newRoute }))
			: [...zombies.fell.map((index) => ({ index, color: look.palette.close })), ...zombies.broken.map((index) => ({ index, color: look.palette.falls }))],
		routes,
		falls: isRoutes ? report?.falls.slice(0, MAX_FALL_LINES) : [],
		player,
		ranges,
	});

	function use(index: number) {
		const isThere = isThing(zombies.grid.cells[index]);
		if (!isRoutes) {
			if (isThere) void zombies.breakBlock(index);
		} else if (zombies.tool === 'spot') {
			zombies.setSpot(index);
			workspace.layer = spotOf(store.open.grid.size, index).z;
		} else if (zombies.changes.has(index) || (zombies.tool === 'take-out' && isThere) || (zombies.tool === 'add' && !isThere)) zombies.tryChange(index);
	}

	function tapPlan({ x, y }: Place) {
		if (isRoutes && zombies.tool === 'look') return;
		use(indexOf(store.open.grid.size, x, y, workspace.layer));
	}

	/** In 3D, "stand here" and "a block" go on top of the block that was tapped. */
	function pick({ index, isTop }: Picked) {
		const above = index + store.open.grid.size ** 2;
		const goesOnTop = isRoutes && isTop && (zombies.tool === 'spot' || zombies.tool === 'add') && above < store.open.grid.cells.length;
		if (isRoutes && zombies.tool === 'look') workspace.layer = spotOf(store.open.grid.size, index).z;
		else use(goesOnTop ? above : index);
	}

	const summary = $derived.by(() => {
		if (!isRoutes) return zombies.broken.length ? `${count(zombies.broken.length + zombies.fell.length, 'block')} lost` : 'Tap a block to break it';
		if (store.open.spot === null) return 'Choose where you stand';
		const main = zombies.changedReport?.routes[0] ?? report?.routes[0];
		if (!main) return zombies.isSearching ? 'Looking for the route…' : 'No route';
		if (!main.arrives) return 'They cannot get to you';
		return `${main.cells.length - 1} steps, ${main.breaks.length ? `breaks ${main.breaks.length}` : 'breaks nothing'}`;
	});
	const MODES: { value: ZombieMode; label: string }[] = [
		{ value: 'routes', label: 'Routes' },
		{ value: 'damage', label: 'Damage' },
	];
</script>

{#snippet modes()}
	<Segments label="What to look at" value={zombies.mode} options={MODES} choose={(mode) => (zombies.mode = mode)} />
{/snippet}

{#snippet tools()}
	<div class="tools" role="group" aria-label="What a tap does">
		{#each TOOLS as { tool, name, icon } (tool)}
			<button class="btn tools__button" aria-pressed={zombies.tool === tool} onclick={() => (zombies.tool = tool)}><Icon name={icon} />{name}</button>
		{/each}
	</div>
{/snippet}

{#snippet mapView()}
	<MapView picture={map} roomOnTop={look.isWide ? 0 : 54} camera={planCamera} label="Plan with the routes of the zombies, layer {workspace.layer - GROUND + 1}" tap={tapPlan}><LayerControl /></MapView>
{/snippet}
{#snippet modelView()}
	<ModelView picture={model} frameKey={store.open.id} {pick} />
{/snippet}

<Bench map={mapView} model={modelView}>
	{#snippet panel()}
		<div class="panel">
			{@render modes()}
			{#if isRoutes}
				{@render tools()}
				<RoutesPanel />
			{:else}
				<DamagePanel />
			{/if}
		</div>
	{/snippet}
	{#snippet dock()}
		<div class="dock">
			<div class="dock__top">
				{@render modes()}
				<button class="btn dock__more" onclick={() => router.openSheet(isRoutes ? 'routes' : 'damage')}><span>{summary}</span><Icon name="up" /></button>
			</div>
			{#if isRoutes}
				{@render tools()}
			{:else}
				<div class="row">
					<button class="btn btn--go" disabled={store.open.spot === null || zombies.isSearching} onclick={() => zombies.runHorde()}><Icon name="play" />Let the horde in</button>
					{#if zombies.horde && zombies.hitCount < zombies.horde.hits.length}<button class="btn" onclick={() => zombies.showHits(zombies.hitCount + 1)}>Next hit</button>{/if}
					{#if zombies.broken.length}<button class="btn" onclick={() => zombies.repair()}>Repair</button>{/if}
				</div>
			{/if}
		</div>
	{/snippet}
</Bench>

{#if !look.isWide && router.sheet === 'routes'}
	<Sheet title="Routes"><RoutesPanel /></Sheet>
{:else if !look.isWide && router.sheet === 'damage'}
	<Sheet title="Damage"><DamagePanel /></Sheet>
{/if}

<style>
	.panel {
		display: grid;
		gap: 1rem;
	}

	.dock {
		display: grid;
		gap: 0.5rem;
	}

	.dock__top {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr);
		gap: 0.5rem;
	}

	.dock__more {
		justify-content: space-between;
	}

	.dock__more span {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.tools {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 0.45rem;
	}

	.tools__button {
		justify-content: flex-start;
	}
</style>
