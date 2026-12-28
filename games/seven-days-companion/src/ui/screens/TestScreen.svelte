<script lang="ts">
	// The horde night: what the zombies do to the base. Nothing here changes the base, until the player keeps a change.
	import { hitOf } from '../../engine/aim.ts';
	import type { Ray } from '../../engine/aim.ts';
	import { isThing } from '../../engine/cell.ts';
	import { indexOf, layerName, spotOf } from '../../engine/grid.ts';
	import { bestLook, distanceBetween } from '../../engine/sight.ts';
	import type { Place } from '../../map/map-camera.ts';
	import type { MapPicture, RouteLine } from '../../map/map-painter.ts';
	import type { ModelPicture } from '../../scene/base-scene.ts';
	import { store } from '../../state/designs.svelte.ts';
	import { look } from '../../state/look.svelte.ts';
	import { router } from '../../state/router.svelte.ts';
	import { settings } from '../../state/settings.svelte.ts';
	import { walker } from '../../state/walker.svelte.ts';
	import { planCamera, workspace } from '../../state/workspace.svelte.ts';
	import { zombies } from '../../state/zombies.svelte.ts';
	import type { ZombieMode, ZombieTool } from '../../state/zombies.svelte.ts';
	import DamagePanel from '../panels/DamagePanel.svelte';
	import LayerControl from '../panels/LayerControl.svelte';
	import NextStep from '../panels/NextStep.svelte';
	import RoutesPanel from '../panels/RoutesPanel.svelte';
	import SpotsPanel from '../panels/SpotsPanel.svelte';
	import Bench from '../parts/Bench.svelte';
	import Icon from '../parts/Icon.svelte';
	import type { IconName } from '../parts/icons.ts';
	import MapView from '../parts/MapView.svelte';
	import ModelView from '../parts/ModelView.svelte';
	import Segments from '../parts/Segments.svelte';
	import Sheet from '../parts/Sheet.svelte';
	import { linesBySight, mainLine } from '../route-lines.ts';
	import { rangesOf } from '../ranges.ts';
	import { count } from '../words.ts';

	const MODES: { value: ZombieMode; label: string }[] = [
		{ value: 'routes', label: 'Route' },
		{ value: 'spots', label: 'Spots' },
		{ value: 'damage', label: 'Damage' },
	];
	const TRIES: { tool: ZombieTool; name: string; icon: IconName }[] = [
		{ tool: 'take-out', name: 'Try without', icon: 'minus' },
		{ tool: 'add', name: 'Try a block', icon: 'plus' },
	];
	const MAX_FALL_LINES = 40;
	const NO_LINE_NEAR = 4;

	const report = $derived(zombies.report);
	const mode = $derived(zombies.mode);
	const spotReport = $derived(zombies.spotReports[store.open.spotAt] ?? null);

	const routes = $derived.by((): RouteLine[] => {
		if (!report || mode === 'damage') return [];
		if (mode === 'spots') return spotReport ? linesBySight([...spotReport.route, ...(spotReport.arrives ? [spotReport.goal] : [])], new Set(spotReport.seen)) : mainLine(report);
		const [, ...sides] = report.routes;
		return [
			...mainLine(report),
			...(zombies.changedReport ? [{ cells: zombies.changedReport.routes[0].cells, look: 'new' as const }] : []),
			...(zombies.showsShortcut && report.shortcut ? [{ cells: report.shortcut.cells, look: 'shortcut' as const }] : []),
			...[...sides, ...report.others].map((route) => ({ cells: route.cells, look: 'other' as const })),
			...(report.wayBack ? [{ cells: report.wayBack.cells, look: 'back' as const }] : []),
		];
	});
	const isRoutes = $derived(mode === 'routes');
	const attacked = $derived(isRoutes && report ? [...report.routes[0].breaks, ...report.attacks] : []);
	/** The wall that breaks when the maze gets too long. */
	const weakWall = $derived(isRoutes ? (report?.shortcut?.breaks ?? []) : []);
	const changed = $derived(isRoutes ? [...zombies.changes.keys()] : []);
	const lost = $derived(mode === 'damage' ? [...zombies.fell.map((index) => ({ index, color: look.palette.close })), ...zombies.broken.map((index) => ({ index, color: look.palette.falls }))] : []);
	const player = $derived(store.stand === null ? null : (report?.goal ?? store.stand));
	const otherSpots = $derived(mode === 'spots' ? store.open.spots.filter((_, at) => at !== store.open.spotAt).map((spot) => spot.index) : []);
	const ranges = $derived(rangesOf(zombies.grid, settings.data));
	const walk = $derived(zombies.route?.cells ?? []);
	const walkAt = $derived(walker.at !== null && walker.at <= walk.length - 1 ? walker.at : null);
	/** From the eyes of the player to where they see the most. */
	const eyes = $derived.by(() => {
		if (!zombies.isLooking || !spotReport) return null;
		const { goal, seen, route } = spotReport;
		return { from: goal, to: bestLook(zombies.grid.size, goal, seen) ?? route.at(-1) ?? goal };
	});
	/** A line right at the feet would cover everything, so it starts a few blocks away. */
	const modelRoutes = $derived.by((): RouteLine[] => {
		if (!eyes || !spotReport) return routes;
		const { goal, route, seen } = spotReport;
		return linesBySight(route, new Set(seen), (index) => distanceBetween(zombies.grid.size, goal, index) < NO_LINE_NEAR);
	});
	const attackColors = $derived([...weakWall.map((index) => ({ index, color: look.palette.close })), ...attacked.map((index) => ({ index, color: look.palette.falls }))]);

	const map = $derived<MapPicture>({
		grid: zombies.grid,
		layer: workspace.layer,
		stage: workspace.stage,
		materials: settings.data.materials,
		palette: look.palette,
		routes,
		landings: isRoutes ? report?.falls.map((fall) => fall.to) : [],
		player,
		otherSpots,
		walkAt: walkAt === null ? null : { cells: walk, at: walkAt },
		frames: [...attackColors, ...changed.map((index) => ({ index, color: look.palette.newRoute })), ...lost],
		ranges,
	});
	const model = $derived<ModelPicture>({
		grid: zombies.grid,
		stage: workspace.stage,
		materials: settings.data.materials,
		palette: look.palette,
		paint: new Map(attackColors.map(({ index, color }) => [index, color])),
		ghosts: [...changed.filter((index) => !isThing(zombies.grid.cells[index])).map((index) => ({ index, color: look.palette.newRoute })), ...lost],
		routes: modelRoutes,
		falls: isRoutes ? report?.falls.slice(0, MAX_FALL_LINES) : [],
		// Nobody sees their own body.
		player: eyes ? null : player,
		otherSpots,
		walk,
		ranges,
	});

	// The plan shows one layer, so it goes along with the zombie that walks.
	$effect(() => {
		if (walkAt !== null) workspace.layer = spotOf(store.open.grid.size, walk[Math.round(walkAt)]).z;
	});

	function use(index: number) {
		const isThere = isThing(zombies.grid.cells[index]);
		if (mode === 'damage') {
			if (isThere) void zombies.breakBlock(index);
		} else if (zombies.placesSpot) {
			zombies.placeSpot(index);
			workspace.layer = spotOf(store.open.grid.size, index).z;
		} else if (zombies.changes.has(index) || (zombies.tool === 'take-out' && isThere) || (zombies.tool === 'add' && !isThere)) zombies.tryChange(index);
	}

	/** In Spots, a tap on another spot goes to stand there. */
	function standOn(index: number): boolean {
		const { size } = store.open.grid;
		const at = store.open.spots.findIndex((spot) => spot.index % size ** 2 === index % size ** 2);
		if (mode !== 'spots' || at < 0) return false;
		zombies.standAt(at);
		return true;
	}

	function tapPlan({ x, y }: Place) {
		const index = indexOf(store.open.grid.size, x, y, workspace.layer);
		if (zombies.tool !== 'look' || mode === 'damage') use(index);
		else standOn(index);
	}

	/** In 3D, a spot and a new block go against the side that was tapped. */
	function tapModel(ray: Ray) {
		const hit = hitOf(zombies.grid, ray);
		if (!hit) return;
		const isNewThing = mode !== 'damage' && (zombies.placesSpot || (zombies.tool === 'add' && !zombies.changes.has(hit.index)));
		if (zombies.tool !== 'look' || mode === 'damage') use(isNewThing ? (hit.next ?? hit.index) : hit.index);
		else workspace.layer = spotOf(store.open.grid.size, hit.index).z;
	}

	const more = $derived.by(() => {
		if (mode === 'damage') return zombies.broken.length ? `${count(zombies.broken.length + zombies.fell.length, 'block')} lost` : 'Tap a block to break it';
		if (mode === 'spots') return spotReport ? `Sees ${spotReport.seen.length} of ${count(spotReport.route.length, 'step')}` : 'Compare your spots';
		return 'All about the route';
	});
	const SHEETS = { routes: 'routes', spots: 'spots', damage: 'damage' } as const;
</script>

{#snippet modes()}
	<Segments label="What to look at" value={mode} options={MODES} choose={(next) => (zombies.mode = next)} />
{/snippet}

{#snippet watchButton()}
	<button class="btn" disabled={walk.length < 2} aria-pressed={walkAt !== null} onclick={() => (walkAt === null ? zombies.watch() : walker.stop())}><Icon name="play" />{walkAt === null ? 'Watch' : 'Stop'}</button>
{/snippet}

{#snippet routeTools()}
	<div class="tools" role="group" aria-label="Tools for the route">
		{@render watchButton()}
		{#each TRIES as { tool, name, icon } (tool)}
			<button class="btn" aria-pressed={zombies.tool === tool} onclick={() => (zombies.tool = zombies.tool === tool ? 'look' : tool)}><Icon name={icon} />{name}</button>
		{/each}
	</div>
{/snippet}

{#snippet spotTools()}
	<div class="tools" role="group" aria-label="Tools for the spots">
		{#each store.open.spots as spot, at (at)}<button class="btn" aria-pressed={at === store.open.spotAt} onclick={() => zombies.standAt(at)}><Icon name="person" /><span class="tools__name">{spot.name}</span></button>{/each}
		{#if zombies.isLooking}{@render watchButton()}{:else if spotReport}<button class="btn" onclick={() => { workspace.showModel(); zombies.isLooking = true; }}><Icon name="eye" />Look from here</button>{/if}
		<button class="btn" aria-pressed={zombies.tool === 'new-spot'} onclick={() => (zombies.tool = 'new-spot')}><Icon name="plus" />Add</button>
	</div>
{/snippet}

{#snippet mapView()}
	<MapView picture={map} roomOnTop={54} camera={planCamera} label="Plan with the routes of the zombies, level {layerName(workspace.layer)}" tap={tapPlan}><LayerControl /></MapView>
{/snippet}
{#snippet modelView()}
	<ModelView picture={model} frameKey={store.open.id} tap={tapModel} {eyes} {walkAt}>
		{#if eyes}
			<div class="eyes"><button class="btn btn--go" onclick={() => (zombies.isLooking = false)}><Icon name="close" />Step out</button><span>Drag to look around</span></div>
		{/if}
	</ModelView>
{/snippet}

{#snippet corner()}
	<button class="btn" onclick={() => router.go('build')}><Icon name="left" />Back to building</button>
{/snippet}

<Bench map={mapView} model={modelView} {corner}>
	{#snippet panel()}
		<div class="panel">
			{@render modes()}
			{#if mode !== 'damage'}<NextStep />{/if}
			{#if mode === 'routes'}
				{@render routeTools()}
				<RoutesPanel />
			{:else if mode === 'spots'}
				<SpotsPanel />
			{:else}
				<DamagePanel />
			{/if}
		</div>
	{/snippet}
	{#snippet dock()}
		<div class="dock">
			<div class="dock__top">
				{@render modes()}
				<button class="btn dock__more" onclick={() => router.openSheet(SHEETS[mode])}><span>{more}</span><Icon name="up" /></button>
			</div>
			{#if mode === 'damage'}
				<div class="row">
					<button class="btn btn--go" disabled={store.stand === null || zombies.isSearching} onclick={() => zombies.runHorde()}><Icon name="play" />Let the horde in</button>
					{#if zombies.horde && zombies.hitCount < zombies.horde.hits.length}<button class="btn" onclick={() => zombies.showHits(zombies.hitCount + 1)}>Next hit</button>{/if}
					{#if zombies.broken.length}<button class="btn" onclick={() => zombies.repair()}>Repair</button>{/if}
				</div>
			{:else}
				{#if mode === 'routes' || zombies.placesSpot || store.stand === null}<NextStep />{/if}
				{#if mode === 'routes'}{@render routeTools()}{:else if !zombies.placesSpot && store.stand !== null}{@render spotTools()}{/if}
			{/if}
		</div>
	{/snippet}
</Bench>

{#if !look.isWide && router.sheet === 'routes'}
	<Sheet title="Route"><RoutesPanel /></Sheet>
{:else if !look.isWide && router.sheet === 'spots'}
	<Sheet title="Places to fight from"><SpotsPanel /></Sheet>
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
		gap: 0.55rem;
	}

	.dock__top {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr);
		gap: 0.5rem;
	}

	.dock__more {
		justify-content: space-between;
		padding-inline: 0.6rem;
	}

	.dock__more span,
	.tools__name {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.tools {
		display: flex;
		flex-wrap: wrap;
		gap: 0.45rem;
	}

	.tools .btn {
		flex: 1 1 auto;
		padding-inline: 0.5rem;
	}

	.tools__name {
		max-width: 8rem;
	}

	.eyes {
		position: absolute;
		left: 0.6rem;
		bottom: 0.6rem;
		display: flex;
		align-items: center;
		gap: 0.6rem;
	}

	.eyes span {
		padding: 0.2rem 0.5rem;
		border-radius: 3px;
		background: var(--panel);
		font: 600 1rem/1.3 var(--head);
	}
</style>
