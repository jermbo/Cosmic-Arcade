<!-- Lab · Tools: shortcuts for testing. Jump the road trip, add coins, freeze the clock. -->
<script lang="ts">
	import { audio } from '../app/audio.ts';
	import { dev, setDev } from '../app/dev.svelte.ts';
	import type { SaveData } from '../app/save.ts';
	import { clearSeen, seenList } from '../app/seen.ts';
	import { arrivals, routeOf, tripLength } from '../core/places.ts';
	import Toggle from './Toggle.svelte';

	interface ToolsProps {
		data: SaveData;
		onUpdate: (fn: (d: SaveData) => SaveData) => void;
	}

	let { data, onUpdate }: ToolsProps = $props();

	const e = $derived(data.endless);
	const route = $derived(routeOf(e.trip));
	const end = $derived(tripLength(route));
	const at = $derived(arrivals(route));
	let stopText = $state<number | null>(null);
	let seenCount = $state(seenList().length);
	let done = $state('');

	const note = (text: string) => {
		done = text;
		audio.play('ui');
		window.setTimeout(() => done === text && (done = ''), 2000);
	};

	/** Puts the road trip at a stop. The map starts fresh there. */
	const jump = (stops: number) => {
		const s = Math.max(0, Math.min(end - 1, Math.round(stops)));
		onUpdate((d) => ({ ...d, endless: { ...d.endless, stops: s, legs: [], paths: undefined } }));
		note(`Road trip now at stop ${s + 1}.`);
	};
	const coins = (n: number) => {
		onUpdate((d) => ({ ...d, coins: d.coins + n }));
		audio.play('coin');
		note(`+${n} coins.`);
	};
</script>

<section class="card lab-card">
	<h2 class="lab-h">Road trip</h2>
	<p class="lab-note">{route.name}: stop {e.stops + 1} of {end}. Places before the stop you jump to give their postcards when you open the trip.</p>
	<p class="lab-sub">Jump to the stop just before:</p>
	<div class="lab-places">
		{#each route.places as pl, i (pl.id)}
			<button type="button" class="btn small" onclick={() => jump(at[i] - 1)}>{pl.name}</button>
		{/each}
	</div>
	<div class="lab-inline">
		<label class="lab-field">
			<span>Go to stop</span>
			<input type="number" min={1} max={end} inputmode="numeric" bind:value={stopText} placeholder={String(e.stops + 1)} />
		</label>
		<button type="button" class="btn" onclick={() => stopText !== null && jump(stopText - 1)}>Go</button>
	</div>
</section>

<section class="card lab-card">
	<h2 class="lab-h">Coins and clock</h2>
	<div class="row wrap lab-actions">
		<button type="button" class="btn" onclick={() => coins(100)}>+100 coins</button>
		<button type="button" class="btn" onclick={() => coins(1000)}>+1000 coins</button>
	</div>
	<Toggle label="Freeze the clock" hint="Clock runs don't count down" on={dev.freezeClock} onChange={(v) => setDev({ freezeClock: v })} />
</section>

<section class="card lab-card">
	<h2 class="lab-h">Dev mode</h2>
	<Toggle label="Board chips" hint="Code, times seen and difficulty under each board" on={dev.chips} onChange={(v) => setDev({ chips: v })} />
	<div class="setting">
		<span>Seen log<small>{seenCount} boards</small></span>
		<button
			type="button"
			class="btn small"
			onclick={() => {
				clearSeen();
				seenCount = 0;
				note('Seen log cleared.');
			}}
			disabled={seenCount === 0}>Clear</button
		>
	</div>
	<button type="button" class="btn ghost small-text" onclick={() => setDev({ on: false })}>Hide the Lab button (tap the Hueway name 7 times to bring it back)</button>
</section>

{#if done}<p class="lab-toast" aria-live="polite">{done}</p>{/if}
