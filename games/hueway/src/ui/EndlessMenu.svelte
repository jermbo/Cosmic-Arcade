<!-- The Endless menu: the Clock run (fast) and the Road trip (calm). -->
<script lang="ts">
	import type { EndlessSave } from '../app/save.ts';
	import { tripOver } from '../app/save.ts';
	import { ALL_POSTCARDS, ROUTES, arrivals, legOf, routeOf } from '../core/places.ts';
	import Icon from './Icon.svelte';
	import Postcard from './Postcard.svelte';

	interface MenuProps {
		endless: EndlessSave;
		onClock: () => void;
		onRoad: () => void;
		onNewTrip: () => void;
		onPostcards: () => void;
		onBack: () => void;
	}

	let { endless, onClock, onRoad, onNewTrip, onPostcards, onBack }: MenuProps = $props();

	const going = $derived(endless.stops > 0 || !!endless.paths);
	const route = $derived(routeOf(endless.trip));
	const leg = $derived(legOf(route, endless.stops));
	const over = $derived(tripOver(endless));
	const got = $derived(endless.postcards.length);
	const fan = $derived(ALL_POSTCARDS.filter((c) => endless.postcards.includes(c.id)).slice(-3));
</script>

<main class="menu page">
	<header class="bar">
		<button type="button" class="icon-btn" onclick={onBack} aria-label="Back">
			<Icon name="back" />
		</button>
		<div class="bar-title">
			<b>Endless</b>
		</div>
	</header>
	<p class="lead">Two ways to keep going. One is quick, one is calm.</p>

	<button type="button" class="mode-card clock-card" onclick={onClock}>
		<span class="mode-art" aria-hidden="true">
			<svg viewBox="0 0 60 60">
				<circle cx="30" cy="32" r="22" class="ma-face" />
				<path d="M30 32 L30 18 M30 32 L40 38" class="ma-hand" />
				<rect x="25" y="4" width="10" height="6" rx="3" class="ma-face" />
			</svg>
		</span>
		<span class="mode-text">
			<b>Clock run</b>
			<span>Race the clock. Each board you solve adds time, and the boards grow.</span>
			<small>{endless.clockBest > 0 ? `Best: ${endless.clockBest} board${endless.clockBest === 1 ? '' : 's'}` : 'No runs yet'}</small>
		</span>
		<span class="mode-go">Play</span>
	</button>

	<div class="mode-card road-card">
		<span class="mode-art" aria-hidden="true">
			<svg viewBox="0 0 60 60">
				<path d="M6 44 C 20 44 18 16 32 16 C 46 16 42 40 54 40" class="ma-road" />
				<circle cx="6" cy="44" r="5" class="ma-dot" />
				<circle cx="54" cy="40" r="5" class="ma-dot" />
			</svg>
		</span>
		<span class="mode-text">
			<b>Road trip</b>
			<span>No clock. Drive the red road from place to place, and collect a postcard at each one.</span>
			<small>{route.name}{over ? ' · Trip done' : going ? ` · Stop ${endless.stops + 1} · ${leg.left} stop${leg.left === 1 ? '' : 's'} to ${leg.place.name}` : ` · First stop: ${leg.place.name}`}</small>
		</span>
		<span class="mode-btns">
			<button type="button" class="btn primary" onclick={onRoad}>
				{over ? 'See the end' : going ? 'Continue' : 'Start'}
			</button>
			{#if going && !over}
				<button type="button" class="btn" onclick={onNewTrip}>New trip</button>
			{/if}
		</span>
	</div>

	<button type="button" class="album-card" onclick={onPostcards}>
		<span class="album-fan" aria-hidden="true">
			{#if fan.length}
				{#each fan as c, i (c.id)}
					<Postcard place={c.place} at={c.at} style={`--i: ${i - (fan.length - 1) / 2}`} />
				{/each}
			{:else}
				<Postcard place={ROUTES[0].places[0]} at={arrivals(ROUTES[0])[0]} locked />
			{/if}
		</span>
		<span class="mode-text">
			<b>Postcards</b>
			<span>{got} of {ALL_POSTCARDS.length} collected{#if endless.tripsDone > 0}{` · ${endless.tripsDone} trip${endless.tripsDone === 1 ? '' : 's'} done`}{/if}</span>
		</span>
	</button>
</main>
