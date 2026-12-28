<script lang="ts">
	// The guide for next to the game: the base level by level, on a blueprint.
	import { isThing, turnOf, withTurn } from '../../engine/cell.ts';
	import { boundsOf, GROUND, indexOf, layerName, spotOf } from '../../engine/grid.ts';
	import { gridAfter, markOf } from '../../engine/guide.ts';
	import { formOf, tiltName } from '../../engine/orient.ts';
	import type { Place } from '../../map/map-camera.ts';
	import type { MapPicture } from '../../map/map-painter.ts';
	import type { ModelPicture } from '../../scene/base-scene.ts';
	import { analysis } from '../../state/analysis.svelte.ts';
	import { construction } from '../../state/construction.svelte.ts';
	import { store } from '../../state/designs.svelte.ts';
	import { look } from '../../state/look.svelte.ts';
	import { router } from '../../state/router.svelte.ts';
	import { settings } from '../../state/settings.svelte.ts';
	import { workspace } from '../../state/workspace.svelte.ts';
	import CarryPanel from '../panels/CarryPanel.svelte';
	import StepCard from '../panels/StepCard.svelte';
	import Bench from '../parts/Bench.svelte';
	import MapView from '../parts/MapView.svelte';
	import ModelView from '../parts/ModelView.svelte';
	import SideView from '../parts/SideView.svelte';
	import Sheet from '../parts/Sheet.svelte';
	import { keepScreenOn } from '../screen-on.ts';
	import { COMPASS, materialsText } from '../words.ts';

	const ROOM_ON_TOP = 56;
	/** For the turn of a block as the player sees it from the start corner. */
	const FACES = ['away from you', 'to the right', 'toward you', 'to the left'];
	const step = $derived(construction.step);
	const bounds = $derived(boundsOf(store.open.grid));
	/** The plan zooms to the blocks of the open step. */
	const stepArea = $derived.by(() => {
		if (!step) return bounds;
		const spots = step.cells.map(({ index }) => spotOf(store.open.grid.size, index));
		const [columns, rows] = [spots.map((spot) => spot.x), spots.map((spot) => spot.y)];
		return { x0: Math.min(...columns), y0: Math.min(...rows), x1: Math.max(...columns), y1: Math.max(...rows) };
	});
	/** The base with this step in it, as it looks when the step is done. */
	const placed = $derived(gridAfter(store.open.grid, construction.steps, construction.at + 1, analysis.guideStart));
	const orders = $derived(new Map(step?.cells.map(({ index, order }) => [index, order])));
	const marked = $derived(new Set(orders.keys()));
	const done = $derived(new Set(step?.cells.filter(({ index }) => store.open.marks.has(markOf(step.kind, index))).map(({ index }) => index)));

	/** The plan turns so the start corner is at the bottom left, as the player sees it in the game. */
	const turn = $derived((4 - store.open.corner) % 4);
	const facing = $derived(COMPASS[(store.open.facing + store.open.corner) % 4]);
	const carry = $derived(materialsText(construction.carry, settings.data));

	const map = $derived<MapPicture>({ grid: placed, layer: step?.z ?? GROUND, stage: 'first', materials: settings.data.materials, palette: look.palette, orders, done, countFrom: bounds });
	const model = $derived<ModelPicture>({ grid: placed, stage: 'first', materials: settings.data.materials, palette: look.palette, bright: marked, layer: step?.z ?? null, player: null });

	let tapped = $state('');
	$effect(() => {
		void construction.at;
		tapped = '';
	});
	$effect(keepScreenOn);

	function tap({ x, y }: Place) {
		if (!step || !bounds) return;
		const index = indexOf(store.open.grid.size, x, y, step.z);
		tapped = [wayText(index), countText(index)].filter(Boolean).join('. ');
		if (orders.has(index)) construction.flip(index);
	}

	/** How to find a block in the game, counted from the start corner. */
	function countText(index: number): string {
		const { x, y, z } = spotOf(store.open.grid.size, index);
		const [left, right, back, front] = [x - bounds!.x0, bounds!.x1 - x, y - bounds!.y0, bounds!.y1 - y];
		const [across, forward] = [[left, front], [back, left], [right, back], [front, right]][store.open.corner];
		return across < 0 || forward < 0 ? '' : `${across + 1} to the right, ${forward + 1} forward, level ${layerName(z)}`;
	}

	/** How a block lies. Nothing for a block that looks the same from all sides. */
	function wayText(index: number): string {
		const cell = placed.cells[index];
		if (!isThing(cell)) return '';
		const lies = tiltName(cell);
		const isTheSame = formOf(cell).key === formOf(withTurn(cell, (turnOf(cell) + 1) % 4)).key;
		const faces = isTheSame ? '' : `Faces ${FACES[(turnOf(cell) + turn) % 4]}`;
		if (!lies) return faces;
		return faces ? `${faces}, ${lies}` : `Goes ${lies}`;
	}

	function useKey(event: KeyboardEvent) {
		if (router.sheet || (event.target as HTMLElement).closest('input, select')) return;
		if (event.key === '[' || event.key === 'ArrowLeft') construction.goTo(construction.at - 1);
		if (event.key === ']' || event.key === 'ArrowRight') construction.goTo(construction.at + 1);
	}
</script>

<svelte:window onkeydown={useKey} />

{#snippet mapView()}
	<MapView picture={map} label="Plan of this step. Tap a block when it is placed." {turn} focus={stepArea} roomOnTop={ROOM_ON_TOP} {tap} />
{/snippet}
{#snippet modelView()}
	<ModelView picture={model} frameKey={store.open.id} />
{/snippet}

{#snippet sidesView()}
	<SideView grid={store.open.grid} layer={step?.z ?? null} {marked} />
{/snippet}
{#snippet corner()}
	{#if workspace.view === 'map' || workspace.view === 'both'}<p class="facing">You face {facing}. {tapped || 'Count from the marked corner.'}</p>{/if}
{/snippet}

<Bench map={mapView} model={modelView} sides={sidesView} {corner}>
	{#snippet panel()}
		<div class="panel">
			<StepCard />
			<CarryPanel />
		</div>
	{/snippet}
	{#snippet dock()}
		<div class="dock">
			<StepCard />
			<button class="btn dock__carry" onclick={() => router.openSheet('carry')}>{carry ? `Carry ${carry}` : 'Materials and start corner'}</button>
		</div>
	{/snippet}
</Bench>

{#if !look.isWide && router.sheet === 'carry'}
	<Sheet title="Carry and gather"><CarryPanel /></Sheet>
{/if}

<style>
	.panel {
		display: grid;
		gap: 1.6rem;
	}

	.dock {
		display: grid;
		gap: 0.55rem;
	}

	.dock__carry {
		width: 100%;
		line-height: 1.2;
	}

	.facing {
		padding: 0.3rem 0.55rem;
		border: var(--edge);
		border-radius: var(--corner);
		background: var(--panel);
		font: 600 1rem/1.25 var(--head);
	}
</style>
