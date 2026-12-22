<script lang="ts">
	// Cooking: pass the device, flip, draw for 30 seconds, pass it on.
	import { untrack } from 'svelte';
	import type { Session } from '../core/session.ts';
	import { COOK_SECONDS, cookIngredient, cookPlayer, cookTotal, endTurn, flipCook, isSolo, redoCook } from '../core/session.ts';
	import { cookingOf } from '../core/tables.ts';
	import { app } from './app.svelte.ts';
	import { autoFlip } from './cards.svelte.ts';
	import DrawingView from './DrawingView.svelte';
	import { useDrawing } from './drawing.svelte.ts';
	import Flipper from './Flipper.svelte';
	import Next from './Next.svelte';
	import PlayingCard from './PlayingCard.svelte';
	import Sketch from './Sketch.svelte';
	import TapedDown from './TapedDown.svelte';

	type Phase = 'ready' | 'drawing' | 'time';

	let { s, paused }: { s: Session; paused: boolean } = $props();
	const drawing = useDrawing(() => s.id);
	const strokes = $derived(drawing.strokes);
	// A turn that was cut off (the page closed) starts again from "ready".
	let phase = $state<Phase>('ready');
	let left = $state(COOK_SECONDS * 1000);
	const turn = $derived(s.cook.done);
	const total = $derived(cookTotal(s));
	const card = $derived(s.cook.current);
	const screen = $derived(s.canvas === 'screen');
	const isPaused = $derived(paused);

	$effect(() => {
		void turn;
		untrack(() => {
			phase = 'ready';
			left = COOK_SECONDS * 1000;
		});
	});

	// Each turn arrives with its card.
	autoFlip(
		() => (s.cook.current ? null : `cook:${turn}`),
		(c) => app.updateSession((x) => flipCook(x, c)),
	);

	// The clock stops while a sheet covers the page.
	$effect(() => {
		if (phase !== 'drawing' || isPaused) return;
		const end = performance.now() + untrack(() => left);
		const tick = setInterval(() => {
			const now = Math.max(0, end - performance.now());
			left = now;
			if (now > 0) return;
			phase = 'time';
			navigator.vibrate?.([180, 80, 180]);
		}, 100);
		return () => clearInterval(tick);
	});

	const who = $derived(isSolo(s) ? `Ingredient ${turn + 1} of ${total}` : cookPlayer(s));
	const info = $derived(card && cookingOf(card));
	const item = $derived(cookIngredient(s));
	const seconds = $derived(Math.ceil(left / 1000));
	const heading = $derived(isSolo(s) ? who : `Pass it to ${who}`);
	const lastTurn = $derived(turn + 1 >= total);
	const next = () => app.updateSession(endTurn);
</script>

{#snippet tape()}
	{#if phase === 'time'}
		<TapedDown note={lastTurn ? 'All done!' : isSolo(s) ? 'Next one!' : 'Pass it on →'} />
	{/if}
{/snippet}

<!-- One page frame for every phase, so the page keeps its place when the phase changes. -->
<div class={!card || !info ? 'body pass' : phase === 'ready' ? 'body' : 'body cooking'}>
	{#if !card || !info}
		<p class="kicker">Turn {turn + 1} of {total}</p>
		<h2>{heading}</h2>
		{#if item}
			<p class="ingredient">{item}</p>
		{/if}
		{#if screen && strokes}
			<DrawingView {strokes} label="The dish so far" />
		{/if}
		{#if !screen}
			<p>Hand over the sketchbook.</p>
		{/if}
	{:else if phase === 'ready'}
		<p class="kicker">Turn {turn + 1} of {total}</p>
		<h2>{heading}</h2>
		{#if item}
			<p class="ingredient">{item}</p>
		{/if}
		<div class="prompt">
			<div class="card-slot">
				<PlayingCard {card} small />
				<Flipper label="Flip again" className="btn small" onCard={(c) => app.updateSession((x) => redoCook(x, c))} />
			</div>
			<div>
				<p class="kicker">{info.kind} · {info.amount}</p>
				<p class="big-text">{info.prompt}</p>
				<p class="twist">{info.how}</p>
			</div>
		</div>
		<p class="hint">{screen ? 'The clock starts when you are ready.' : 'Hand over the sketchbook. The clock starts when you are ready.'}</p>
		{#if screen && strokes && strokes.length > 0}
			<div class="so-far">
				<DrawingView {strokes} label="The dish so far" />
			</div>
		{/if}
	{:else}
		<div class="cook-grid">
			<div class="cook-head">
				<div class="clock{seconds <= 5 ? ' hurry' : ''}" role="timer" aria-label={`${seconds} seconds left`}><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="44" /><circle class="rest" cx="50" cy="50" r="44" pathLength="100" style:stroke-dashoffset={100 - (left / (COOK_SECONDS * 1000)) * 100} /></svg><strong>{seconds}</strong></div>
				<div>
					<p class="kicker">{phase !== 'time' ? `${who} · ${info.amount}` : left > 0 ? 'Done!' : "Time's up"}</p>
					<p>{#if item}<strong class="ingredient">{item}</strong>{/if} <strong>{info.prompt}</strong> {info.how}</p>
				</div>
				{#if phase === 'drawing'}
					<button type="button" class="btn small" onclick={() => (phase = 'time')}>Done</button>
				{/if}
			</div>
			{#if screen && strokes}
				{#key turn}
					<Sketch {strokes} onChange={drawing.save} locked={phase === 'time'} over={tape} />
				{/key}
			{/if}
			{#if !screen}
				<div class="paper-box">
					<p class="paper-note">{phase === 'time' ? 'Pencils down.' : 'Draw your piece in the sketchbook.'}</p>
					{@render tape()}
				</div>
			{/if}
		</div>
	{/if}
</div>
{#if !card || !info}
	<footer class="foot">
		{#if app.data.settings.ownDeck}
			{#key turn}
				<Flipper label="Flip your card" className="btn primary big" onCard={(c) => app.updateSession((x) => flipCook(x, c))} />
			{/key}
		{:else}
			<p class="dealing" role="status">Dealing your card…</p>
		{/if}
	</footer>
{:else if phase === 'ready'}
	<footer class="foot">
		<Next onClick={() => (phase = 'drawing')}>Start {COOK_SECONDS} seconds</Next>
	</footer>
{:else if phase === 'time'}
	<footer class="foot">
		<Next onClick={next}>{lastTurn ? 'The dish is done →' : isSolo(s) ? 'Next ingredient →' : `Pass it to ${cookPlayer(s, turn + 1)} →`}</Next>
	</footer>
{/if}
