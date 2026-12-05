<script module lang="ts">
	import type { BotId } from '../core/bot.ts';
	import type { Size } from '../core/rules.ts';

	export const BOT_BLURB: Record<BotId, string> = {
		sleepy: 'Half awake. Plays almost any move.',
		steady: 'Thinks one move ahead. Loves corners.',
		sharp: 'Looks far ahead. Plays the end exactly.',
	};

	const SIZE_BLURB: Record<Size, string> = { 6: 'Quick', 8: 'Classic', 10: 'Long' };
</script>

<script lang="ts">
	import { audio } from '../app/audio.ts';
	import type { Opponent } from '../app/game.ts';
	import type { SaveData, Setup } from '../app/save.ts';
	import { BOT_NAME } from '../app/save.ts';
	import { EARN } from '../app/shop.ts';
	import { BOT_IDS } from '../core/bot.ts';
	import { SIZES } from '../core/rules.ts';
	import BotFace from './BotFace.svelte';
	import Icon from './Icon.svelte';
	import PairFace from './PairFace.svelte';
	import PipChip from './PipChip.svelte';
	import Screen from './Screen.svelte';
	import Stone from './Stone.svelte';

	interface SetupProps {
		data: SaveData;
		onChange: (s: Setup) => void;
		onStart: () => void;
		onBack: () => void;
	}

	let { data, onChange, onStart, onBack }: SetupProps = $props();
	const s = $derived(data.setup);
	const set = <K extends keyof Setup>(k: K, v: Setup[K]) => {
		audio.play('ui');
		onChange({ ...s, [k]: v });
	};
	const opponents: Opponent[] = [...BOT_IDS, 'pair'];
</script>

{#snippet right()}<PipChip pips={data.pips} />{/snippet}

<Screen title="New game" {onBack} {right}>
	{#if data.game}<p class="lead warn">Starting a new game ends the one in progress. Its Pips are lost.</p>{/if}
	<section class="pick">
		<h2 class="pick-title">Who do you play?</h2>
		<ul class="list" role="radiogroup" aria-label="Opponent">
			{#each opponents as o (o)}
				{@const st = o === 'pair' ? null : data.stats[o]}
				<li>
					<button type="button" role="radio" aria-checked={s.opponent === o} class={`row-btn opp${s.opponent === o ? ' on' : ''}`} onclick={() => set('opponent', o)}>
						<span class="opp-face">{#if o === 'pair'}<PairFace size={44} />{:else}<BotFace bot={o} size={48} />{/if}</span>
						<span class="row-mid">
							<b>{o === 'pair' ? 'Pass and play' : BOT_NAME[o]}</b>
							<span>{o === 'pair' ? 'Two people, one phone. No Pips.' : BOT_BLURB[o]}</span>
						</span>
						<span class="row-end">
							{#if st}
								<span>{st.wins} won</span>
								<small>Win +{EARN.win[o as BotId]}</small>
							{:else}
								<Icon name="people" />
							{/if}
						</span>
					</button>
				</li>
			{/each}
		</ul>
	</section>

	<section class="pick">
		<h2 class="pick-title">Board</h2>
		<div class="size-pick" role="radiogroup" aria-label="Board size">
			{#each SIZES as n (n)}
				<button type="button" role="radio" aria-checked={s.size === n} class={`size-btn${s.size === n ? ' on' : ''}`} onclick={() => set('size', n)}>
					<span class="size-grid" style:--n={n} aria-hidden="true"></span>
					<b>{n}×{n}</b>
					<span>{SIZE_BLURB[n]}</span>
				</button>
			{/each}
		</div>
	</section>

	{#if s.opponent !== 'pair'}
		<section class="pick">
			<h2 class="pick-title">You play</h2>
			<div class="seg wide" role="group" aria-label="Who goes first">
				<button type="button" aria-pressed={s.first} onclick={() => set('first', true)}><Stone side={1} className="mini stones-river" /> Dark, first</button>
				<button type="button" aria-pressed={!s.first} onclick={() => set('first', false)}><Stone side={2} className="mini stones-river" /> Light, second</button>
			</div>
		</section>
	{/if}

	<button type="button" class="btn primary wide start-btn" onclick={onStart}><Icon name="play" size={18} /> Start</button>
</Screen>
