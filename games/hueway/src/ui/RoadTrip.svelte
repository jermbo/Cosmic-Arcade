<!-- The Road trip: no clock, the red road from place to place. -->
<script lang="ts">
	import { onMount } from 'svelte';
	import { audio } from '../app/audio.ts';
	import type { Paths } from '../app/game.ts';
	import type { EndlessSave, Leg } from '../app/save.ts';
	import { tripOver } from '../app/save.ts';
	import type { Earning, Looks } from '../app/shop.ts';
	import type { Settings } from '../app/save.ts';
	import { entryRow, exitRow, roadBoard } from '../core/endless.ts';
	import type { Place } from '../core/places.ts';
	import { SCENE_GROUND, arrivals, legOf, roadSize, routeOf } from '../core/places.ts';
	import Earned from './Earned.svelte';
	import Icon from './Icon.svelte';
	import MapFlag from './MapFlag.svelte';
	import MapLeg from './MapLeg.svelte';
	import Postcard from './Postcard.svelte';
	import RunBoard from './RunBoard.svelte';
	import Tint from './Tint.svelte';

	interface Arrival {
		places: Place[];
		earned: Earning[];
	}

	interface RoadProps {
		endless: EndlessSave;
		coins: number;
		looks: Looks;
		settings: Settings;
		onSave: (paths: Paths) => void;
		onStop: (leg: Leg) => { earned: Earning[]; coins: number; places: Place[] };
		/** Postcards a trip had earned before it had places. */
		onCatchUp: () => Arrival;
		onNewTrip: () => void;
		onPostcards: () => void;
		onSettings: () => void;
		onExit: () => void;
	}

	let { endless, coins, looks, settings, onSave, onStop, onCatchUp, onNewTrip, onPostcards, onSettings, onExit }: RoadProps = $props();

	const groundOf = (trip: number, stop: number) => `color-mix(in oklab, ${SCENE_GROUND[legOf(routeOf(trip), stop).place.scene]} 40%, var(--board))`;

	const trip = $derived(endless.trip);
	const stops = $derived(endless.stops);
	const legs = $derived(endless.legs);
	const route = $derived(routeOf(trip));
	const at = $derived(arrivals(route));
	const leg = $derived(legOf(route, stops));
	const over = $derived(tripOver(endless));
	const lastLeg = $derived(legs[legs.length - 1]);
	const entry = $derived(stops > 0 && lastLeg ? Math.floor(lastLeg.road[lastLeg.road.length - 1] / lastLeg.size) : null);
	// Only remade when the trip, the stop or the entry changes (not on every save).
	const p = $derived(over ? null : roadBoard(trip, stops, entry));
	let toast = $state.raw<{ earned: Earning[]; key: number } | null>(null);
	let drawing = $state(-1);
	let cheer = $state(false);
	let askNew = $state(false);
	let arrival = $state.raw<Arrival | null>(null);
	let mapEl: HTMLDivElement;
	$effect(() => {
		void stops;
		mapEl?.scrollTo({ left: mapEl.scrollWidth, behavior: 'smooth' });
	});
	// Make the next stop early, in the background.
	$effect(() => {
		if (!p) return;
		const board = p;
		const t = trip;
		const s = stops;
		const end = at[at.length - 1];
		const id = window.setTimeout(() => {
			if (s + 1 < end) roadBoard(t, s + 1, exitRow(board));
		}, 300);
		return () => clearTimeout(id);
	});
	// A trip from before places: hand over the postcards it has already earned.
	onMount(() => {
		const got = onCatchUp();
		if (got.places.length) {
			arrival = got;
			audio.play('solve');
		}
	});

	const solved = () => {
		if (!p) return;
		cheer = true;
		const done: Leg = { size: p.w, road: p.solution[0], others: p.solution.slice(1) };
		window.setTimeout(() => {
			const res = onStop(done);
			toast = { earned: res.earned, key: Date.now() };
			cheer = false;
			audio.play('coin');
			if (res.places.length) {
				window.setTimeout(() => {
					arrival = { places: res.places, earned: res.earned.filter((e) => e.label !== 'Stop reached') };
					audio.play('solve');
					audio.duck(3);
				}, 500);
			}
		}, 800);
	};

	const H = 52;
	// Where the road enters each map leg, as a share of its height.
	const inYs = $derived(
		legs.map((l, i) => {
			if (i === 0) return (Math.floor(l.road[0] / l.size) + 0.5) / l.size;
			const prev = legs[i - 1];
			return (Math.floor(prev.road[prev.road.length - 1] / prev.size) + 0.5) / prev.size;
		}),
	);
	const fromStart = $derived(legs.length === stops);
	const first = $derived(stops - legs.length);
	const next = $derived(routeOf(trip + 1));
	const showEnd = $derived(over && (!arrival || arrival.places.some((pl) => pl.id === route.places[route.places.length - 1].id)));
	const card = $derived(arrival ? arrival.places[arrival.places.length - 1] : null);
	const cardAt = $derived(card ? at[route.places.indexOf(card)] : 0);
</script>

<div class="play endless-play road">
	<header class="bar">
		<button type="button" class="icon-btn" onclick={onExit} aria-label="Back">
			<Icon name="back" />
		</button>
		<div class="bar-title">
			<b>Road trip</b>
			<span>{over ? route.name : `Stop ${stops + 1} · ${roadSize(trip, stops)}×${roadSize(trip, stops)}`}</span>
		</div>
		<button type="button" class="icon-btn" onclick={() => (over ? onNewTrip() : (askNew = true))} aria-label="New trip">
			<Icon name="shuffle" />
		</button>
		<button type="button" class="icon-btn" onclick={onSettings} aria-label="Settings">
			<Icon name="gear" />
		</button>
	</header>

	<div class="road-map" bind:this={mapEl} aria-label={`Map: ${stops} stops so far`}>
		{#if fromStart}
			<span class="map-start" aria-hidden="true">
				<svg viewBox="0 0 20 28" width={16} height={22}>
					<path d="M10 27 C 4 18 1 14 1 9.5 A 9 9 0 0 1 19 9.5 C 19 14 16 18 10 27 Z" class="pin" />
					<circle cx="10" cy="9.5" r="3.6" class="pin-hole" />
				</svg>
			</span>
		{/if}
		{#each legs as l, i (first + i)}
			{@const stop = first + i}
			{@const place = at.indexOf(stop + 1)}
			<span class="map-step">
				<MapLeg leg={l} inY={inYs[i]} h={H} ground={groundOf(trip, stop)} />
				{#if place >= 0}<MapFlag place={route.places[place]} h={H} />{/if}
			</span>
		{/each}
		{#if !over}
			<span class="map-next" style={`height: ${H}px; width: ${H}px`}>
				<Tint size={26} color={drawing >= 0 ? drawing : 0} mood={cheer ? 'happy' : drawing >= 0 ? 'draw' : 'idle'} />
			</span>
		{/if}
		{#if toast}
			{#key toast.key}
				<span class="road-toast">
					+{toast.earned.reduce((s, e) => s + e.coins, 0)}
				</span>
			{/key}
		{/if}
	</div>

	{#if !over}
		<div class="road-next">
			<span class="rn-flag" style={`background: ${SCENE_GROUND[leg.place.scene]}`} aria-hidden="true"></span>
			<span class="rn-text">
				<b>{leg.place.name}</b> in {leg.left} stop{leg.left === 1 ? '' : 's'}
			</span>
			<span class="rn-bar" aria-hidden="true">
				<i style={`width: ${(leg.done / leg.place.stops) * 100}%`}></i>
			</span>
		</div>
	{/if}

	{#if p}
		{#key p.id}
			<RunBoard
				{p}
				{looks}
				{settings}
				initial={endless.paths}
				onChange={onSave}
				onSolved={solved}
				onDrawing={(c) => (drawing = c)}
				edges={{ inRow: entryRow(p), outRow: exitRow(p) }}
			/>
		{/key}
		<p class="key-help">The red road comes in on the left and leaves on the right. The next stop starts where it leaves.</p>
	{/if}

	{#if arrival || over}
		<div class="sheet-back">
			<div class="sheet arrival" role="dialog" aria-modal="true" aria-label={showEnd ? 'Trip done' : `You reached ${card?.name}`}>
				{#if showEnd}
					<div class="card-fan" aria-hidden="true">
						{#each route.places as pl, i (pl.id)}
							<Postcard place={pl} at={at[i]} className="fanned" style={`--i: ${i - (route.places.length - 1) / 2}`} />
						{/each}
					</div>
					<h2>Trip done!</h2>
					<p>You drove {route.name} from start to end: {stops} stops and {route.places.length} postcards. Next up: <b>{next.name}</b>.</p>
				{:else if card}
					<Postcard place={card} at={cardAt} className="tossed" />
					<h2>You reached {card.name}!</h2>
					<p>{arrival && arrival.places.length > 1 ? `Plus ${arrival.places.length - 1} more postcard${arrival.places.length > 2 ? 's' : ''} from this trip. ` : ''}Next: <b>{leg.place.name}</b>, {leg.left} stop{leg.left === 1 ? '' : 's'} on.</p>
				{/if}
				{#if arrival && arrival.earned.length > 0}<Earned earned={arrival.earned} {coins} />{/if}
				<div class="row">
					{#if showEnd}
						<button type="button" class="btn" onclick={onPostcards}>Postcards</button>
						<!-- svelte-ignore a11y_autofocus -->
						<button
							type="button"
							class="btn primary"
							onclick={() => {
								arrival = null;
								onNewTrip();
							}}
							autofocus
						>
							Next trip
						</button>
					{:else}
						<button type="button" class="btn" onclick={onPostcards}>Postcards</button>
						<!-- svelte-ignore a11y_autofocus -->
						<button type="button" class="btn primary" onclick={() => (arrival = null)} autofocus>Keep driving</button>
					{/if}
				</div>
			</div>
		</div>
	{/if}

	{#if askNew}
		<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
		<div class="sheet-back" onclick={() => (askNew = false)}>
			<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions, a11y_interactive_supports_focus -->
			<div class="sheet small" role="dialog" aria-modal="true" aria-label="New trip" onclick={(e) => e.stopPropagation()}>
				<h2>Start a new trip?</h2>
				<p>This trip ends at {stops} stop{stops === 1 ? '' : 's'}, before {route.places[route.places.length - 1].name}. Your postcards stay. The new trip takes {next.name}.</p>
				<div class="row">
					<button type="button" class="btn" onclick={() => (askNew = false)}>Keep going</button>
					<button
						type="button"
						class="btn primary"
						onclick={() => {
							askNew = false;
							onNewTrip();
						}}
					>
						New trip
					</button>
				</div>
			</div>
		</div>
	{/if}
</div>
