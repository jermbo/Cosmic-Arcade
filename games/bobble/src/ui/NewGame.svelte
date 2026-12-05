<script lang="ts">
	import { audio } from '../app/audio.ts';
	import type { SaveData } from '../app/save.ts';
	import { LEVEL_NAME } from '../app/save.ts';
	import { EARN } from '../app/shop.ts';
	import type { Level } from '../core/game.ts';
	import { LEVELS } from '../core/game.ts';
	import CoinChip from './CoinChip.svelte';
	import Icon from './Icon.svelte';
	import RivalFace from './RivalFace.svelte';
	import Screen from './Screen.svelte';
	import { LEVEL_BLURB } from './menus.ts';

	interface NewGameProps {
		data: SaveData;
		onPick: (level: Level) => void;
		onNext: () => void;
		onBack: () => void;
	}

	let { data, onPick, onNext, onBack }: NewGameProps = $props();
	const level = $derived(data.setup.level);
</script>

<Screen title="New game" {onBack}>
	{#snippet right()}<CoinChip coins={data.coins} />{/snippet}
	{#if data.game}
		<p class="lead warn">Starting a new game ends the one in progress.</p>
	{/if}
	<section class="pick">
		<h2 class="pick-title">Pick your rival</h2>
		<ul class="list" role="radiogroup" aria-label="Rival">
			{#each LEVELS as l (l)}
				{@const st = data.stats[l]}
				<li>
					<button
						type="button"
						role="radio"
						aria-checked={level === l}
						class={`row-btn opp${level === l ? ' on' : ''}`}
						onclick={() => {
							audio.play('ui');
							onPick(l);
						}}
					>
						<span class="opp-face"><RivalFace level={l} size={48} /></span>
						<span class="row-mid">
							<b>{LEVEL_NAME[l]}</b>
							<span>{LEVEL_BLURB[l]}</span>
						</span>
						<span class="row-end">
							<span>{st.wins} won</span>
							<small>{st.best !== null ? `Best ${st.best} shots` : `Win +${EARN.win[l]}`}</small>
						</span>
					</button>
				</li>
			{/each}
		</ul>
	</section>
	<button type="button" class="btn primary wide start-btn" onclick={onNext}><Icon name="play" size={18} /> Place your fleet</button>
</Screen>
