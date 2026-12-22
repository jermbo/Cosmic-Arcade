<!-- Window mended: stats, then coins counting up. -->
<script lang="ts">
	import { every } from '@arcade/app-life';
	import { untrack } from 'svelte';
	import { audio } from '../app/audio.ts';
	import { formatTime } from '../app/save.ts';
	import { autofocus } from './focus.ts';
	import Icon from './Icon.svelte';
	import Mozzi from './Mozzi.svelte';
	import type { FinishInfo } from './Play.svelte';

	interface Props {
		r: FinishInfo & { time: number; hints: number; shown: number };
		label: string;
		onNext?: () => void;
		nextLabel?: string;
		onQuit: () => void;
		calm: boolean;
	}

	let { r, label, onNext, nextLabel, onQuit, calm }: Props = $props();

	const total = $derived(r.earned.reduce((s, e) => s + e.coins, 0));
	let shown = $state(untrack(() => (calm ? total : 0)));

	// The coins count up in about 24 steps, then the timer ends.
	const COUNT_STEP_MS = 45;
	const COUNT_STEPS = 24;
	$effect(() => {
		const t = total;
		const c = calm;
		if (c || t === 0) return;
		let v = 0;
		const stop = every(COUNT_STEP_MS, () => {
			v = Math.min(t, v + Math.max(1, Math.ceil(t / COUNT_STEPS)));
			shown = v;
			if (v % 5 === 0 || v === t) audio.play('coin', { gain: 0.6 });
			if (v >= t) stop();
		});
		return stop;
	});
</script>

<div class="overlay results-overlay" data-layer>
	<div class="card modal results" role="dialog" aria-label="Window mended">
		<div class="results-mascot"><Mozzi mood="cheer" size={84} /></div>
		<h2>Window mended!</h2>
		<p class="muted">{label}</p>
		<dl class="stats">
			<div><dt>Time</dt><dd>{formatTime(r.time)}</dd></div>
			<div><dt>Hints</dt><dd>{r.hints}{#if r.shown > 0}<small> ({r.shown} shown)</small>{/if}</dd></div>
			<div><dt>Best</dt><dd>{r.best !== null ? formatTime(r.best) : '–'}</dd></div>
			{#if r.dailyToday}
				<div><dt>Streak</dt><dd>{r.streak}</dd></div>
			{/if}
		</dl>
		{#if r.earned.length > 0}
			<div class="earned" aria-label="You earned {total} coins. You have {r.coins}.">
				<ul>
					{#each r.earned as e, i (e.label)}
						<li style:--i={String(i)}><span>{e.label}</span><b>+{e.coins}</b></li>
					{/each}
				</ul>
				<p class="earned-total"><Icon name="coin" size={20} /> <b>+{shown}</b> <span class="muted">· {r.coins} in total</span></p>
			</div>
		{:else}
			<p class="muted small">You mended this one before, so it earns no coins this time.</p>
		{/if}
		{#if r.isBest}<p class="badge-line">New best time!</p>{/if}
		<div class="stack">{#if onNext}<button class="btn btn-main" use:autofocus onclick={onNext}><Icon name="play" /> {nextLabel ?? 'Next window'}</button>{/if}<button class="btn" use:autofocus={!onNext} onclick={onQuit}><Icon name="home" /> Back to the workshop</button></div>
	</div>
</div>
