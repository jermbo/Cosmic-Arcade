<script lang="ts">
	import { onMount } from 'svelte';
	import { audio } from '../app/audio.ts';
	import { LEVEL_NAME } from '../app/save.ts';
	import type { GameState } from '../core/game.ts';
	import CoinIcon from './CoinIcon.svelte';
	import Icon from './Icon.svelte';
	import RivalFace from './RivalFace.svelte';
	import type { FinishInfo } from './play.ts';

	interface EndSheetProps {
		info: FinishInfo;
		game: GameState;
		calm: boolean;
		onAgain: () => void;
		onNewGame: () => void;
		onMenu: () => void;
	}

	let { info, game, calm, onAgain, onNewGame, onMenu }: EndSheetProps = $props();

	// Each earning slides in after the last, with a soft tick, and the total counts up.
	const STEP = 320;
	const START = 700;
	// svelte-ignore state_referenced_locally
	let shown = $state(calm ? info.total : 0);
	onMount(() => {
		if (calm || !info.total) return;
		const ts: number[] = [];
		let sum = 0;
		info.earned.forEach((e, k) => {
			const from = sum;
			sum += e.coins;
			const to = sum;
			ts.push(
				window.setTimeout(() => {
					audio.play('coin', { gain: 0.55 });
					const t0 = performance.now();
					const tick = () => {
						const f = Math.min(1, (performance.now() - t0) / 260);
						shown = Math.round(from + (to - from) * f);
						if (f < 1) ts.push(window.setTimeout(tick, 30));
					};
					tick();
				}, START + k * STEP),
			);
		});
		return () => ts.forEach(clearTimeout);
	});
	const title = $derived(info.won ? 'You win!' : 'The rival wins');
	const sub = $derived(info.won ? (info.newBest ? `A new best on ${LEVEL_NAME[game.level]}!` : 'Calm seas and a clear win.') : 'So close. Try again?');
	const acc = $derived(game.fired.you ? Math.round((game.hits.you / game.fired.you) * 100) : 0);
</script>

<div class="sheet-back" data-layer="true">
	<div class="sheet end-sheet" role="dialog" aria-modal="true" aria-label={title}>
		<div class="end-face"><RivalFace level={game.level} mood={info.won ? 'sad' : 'happy'} size={72} /></div>
		<h2>{title}</h2>
		<p class="muted">{sub}</p>
		<div class="end-stats">
			<span><b>{game.shots.you}</b><small>Shots</small></span>
			<span><b>{game.hits.you}</b><small>Hits</small></span>
			<span><b>{acc}%</b><small>Aim</small></span>
			<span><b>{game.seas.rival.sunk.length}/5</b><small>Sunk</small></span>
		</div>
		<ul class="earn-list">
			{#each info.earned as e, k (e.label)}
				<li class={calm ? undefined : 'earn-in'} style="animation-delay: {START + k * STEP}ms"><span>{e.label}</span><b>+{e.coins}</b></li>
			{/each}
			{#if !info.earned.length}
				<li class="muted">No Coins this time. Each boat you sink pays.</li>
			{/if}
		</ul>
		<p class="earn-total"><CoinIcon /> +{shown} <span class="muted">· {info.coins - info.total + shown} in all</span></p>
		<!-- svelte-ignore a11y_autofocus -->
		<button type="button" class="btn primary wide" onclick={onAgain} autofocus><Icon name="reset" size={18} /> Play again</button>
		<div class="row">
			<button type="button" class="btn" onclick={onNewGame}>New game</button>
			<button type="button" class="btn" onclick={onMenu}>Menu</button>
		</div>
	</div>
</div>
