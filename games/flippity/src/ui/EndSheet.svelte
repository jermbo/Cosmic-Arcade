<script lang="ts">
	import { BOT_NAME } from '../app/save.ts';
	import { groupEarnings } from '../app/shop.ts';
	import type { BotId } from '../core/bot.ts';
	import { DARK, LIGHT } from '../core/rules.ts';
	import type { Mood } from './BotFace.svelte';
	import BotFace from './BotFace.svelte';
	import Icon from './Icon.svelte';
	import type { FinishInfo } from './Play.svelte';
	import PipIcon from './PipIcon.svelte';
	import Stone from './Stone.svelte';

	let { info, bot, stoneLook, onAgain, onNewGame, onMenu }: { info: FinishInfo; bot: BotId | null; stoneLook: string; onAgain: () => void; onNewGame: () => void; onMenu: () => void } = $props();

	const title = $derived(
		bot ? (info.outcome === 'win' ? 'You win!' : info.outcome === 'loss' ? `${BOT_NAME[bot]} wins` : 'A draw') : info.winner === 0 ? 'A draw' : `${info.winner === DARK ? 'Dark' : 'Light'} wins!`,
	);
	const sub = $derived(bot ? (info.outcome === 'win' ? 'Nicely flipped.' : info.outcome === 'loss' ? 'So close. Try again?' : 'Even all the way.') : 'Good game, both of you.');
	const mood: Mood = $derived(info.outcome === 'loss' ? 'happy' : info.outcome === 'win' ? 'sad' : 'idle');
	const groups = $derived(groupEarnings(info.earned));
</script>

<div class="sheet-back" data-layer="true">
	<div class="sheet end-sheet" role="dialog" aria-modal="true" aria-label={title}>
		<div class="end-face">{#if bot}<BotFace {bot} {mood} size={72} />{:else}<Stone side={info.winner || DARK} className={`big stones-${stoneLook}`} />{/if}</div>
		<h2>{title}</h2>
		<p class="muted">{sub}</p>
		<div class={`end-score stones-${stoneLook}`}>
			<span class={info.winner === DARK ? 'won' : ''}><Stone side={DARK} className="mini" /> {info.dark}</span>
			<span class="dash">–</span>
			<span class={info.winner === LIGHT ? 'won' : ''}><Stone side={LIGHT} className="mini" /> {info.light}</span>
		</div>
		{#if bot}
			<ul class="earn-list">
				{#each groups as e (e.label)}
					<li>
						<span>{e.label}{#if e.times > 1}<small> ×{e.times}</small>{/if}</span>
						<b>+{e.pips}</b>
					</li>
				{/each}
				{#if !groups.length}<li class="muted">No Pips this time. Corners and big flips pay.</li>{/if}
			</ul>
			<p class="earn-total"><PipIcon /> +{info.total} <span class="muted">· {info.pips} in all</span></p>
		{/if}
		{#if !bot}<p class="muted small">Pass and play earns no Pips.</p>{/if}
		<!-- svelte-ignore a11y_autofocus -->
		<button type="button" class="btn primary wide" onclick={onAgain} autofocus><Icon name="reset" size={18} /> Play again</button>
		<div class="row">
			<button type="button" class="btn" onclick={onNewGame}>New game</button>
			<button type="button" class="btn" onclick={onMenu}>Menu</button>
		</div>
	</div>
</div>
