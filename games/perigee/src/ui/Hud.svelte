<!-- What the player sees over the run. -->
<script lang="ts">
	import { hud } from '../app/hud.svelte.ts';
	import type { WorldId } from '../core/types.ts';
	import { CHASE } from '../core/tuning.ts';
	import { WORLDS } from '../core/worlds.ts';
	import Icon from './Icon.svelte';

	let { world, onPause }: { world: WorldId; onPause: () => void } = $props();
	const marks = [CHASE.double, CHASE.triple];
</script>

<div class="hud">
	<div class="hud__score">
		<strong>{hud.score.toLocaleString('en')}</strong>
		<span>{hud.meters.toLocaleString('en')} m</span>
		<span class="hud__shards"><Icon name="shard" />{hud.shards}</span>
	</div>

	<div class={['chase', hud.danger > 0.75 && 'chase--near']}>
		<span class="chase__times" data-times={hud.times}>x{hud.times}</span>
		<div class="chase__meter">
			<span class="chase__name">{WORLDS[world].chaser}</span>
			<div class="chase__bar" role="meter" aria-label="How close the {WORLDS[world].chaser} is" aria-valuemin="0" aria-valuemax="100" aria-valuenow={Math.round(hud.danger * 100)}>
				<span class="chase__fill" style:transform="scaleX({hud.danger})"></span>
				{#each marks as mark (mark)}<span class="chase__mark" style:left="{mark * 100}%"></span>{/each}
			</div>
		</div>
	</div>

	<button type="button" class="icon-button hud__pause" onclick={onPause} aria-label="Pause"><Icon name="pause" /></button>

	<div class="hud__powers">
		{#each hud.powers as power (power.id)}
			<span class="power" data-power={power.id}>
				<Icon name={power.id} />
				<span class="power__bar"><span style:transform="scaleX({power.share})"></span></span>
			</span>
		{/each}
	</div>

	{#if hud.banner}<p class="hud__banner">{hud.banner}</p>{/if}
	<div class="hud__pops" aria-live="polite">
		{#each hud.pops as pop (pop.id)}<p class="pop pop--{pop.kind}">{pop.text}</p>{/each}
	</div>
	{#if hud.lesson}<p class="hud__lesson">{hud.lesson}</p>{/if}
	{#if hud.count}{#key hud.count}<p class="hud__count">{hud.count}</p>{/key}{/if}
</div>
