<!-- The first screen. The bot runs behind it. -->
<script lang="ts">
	import { bindVersionDoor } from '@arcade/app-life';
	import type { SaveData } from '../app/save.ts';
	import { APP_VERSION } from '../app/version.ts';
	import type { WorldId } from '../core/types.ts';
	import { WORLD_IDS, WORLDS } from '../core/worlds.ts';
	import Icon from './Icon.svelte';

	interface Props {
		data: SaveData;
		onRun: () => void;
		onWorld: (world: WorldId) => void;
		onLocker: () => void;
		onGoals: () => void;
		onSettings: () => void;
		onInstall?: () => void;
	}
	let { data, onRun, onWorld, onLocker, onGoals, onSettings, onInstall }: Props = $props();
	const world = $derived(WORLDS[data.world]);
</script>

<main class="title" data-layer="true">
	<header class="title__top">
		<div>
			<h1 class="title__name">
				Perigee
				<svg class="title__orbit" viewBox="0 0 120 60" aria-hidden="true">
					<ellipse cx="60" cy="30" rx="54" ry="22" transform="rotate(-9 60 30)" />
					<circle class="title__planet" cx="37" cy="33" r="11" />
					<circle class="title__runner" cx="7.5" cy="39" r="4.5" />
				</svg>
			</h1>
			<p class="title__line">The closer it gets, the more you score.</p>
		</div>
		<span class="purse"><Icon name="shard" />{data.shards.toLocaleString('en')}</span>
	</header>

	<div class="title__bottom">
		<div class="worlds" role="group" aria-label="World">
			{#each WORLD_IDS as id (id)}
				<button type="button" class="world" aria-pressed={data.world === id} onclick={() => onWorld(id)}>
					<span class="world__name">{WORLDS[id].name}</span>
					<span class="world__best">{data.best[id].score ? `Best ${data.best[id].score.toLocaleString('en')}` : 'Not run yet'}</span>
				</button>
			{/each}
		</div>
		<p class="title__about">{world.about}</p>
		<button type="button" class="button button--main" onclick={onRun}>Run</button>
		<div class="title__more">
			<button type="button" class="button" onclick={onLocker}><Icon name="locker" />Locker</button>
			<button type="button" class="button" onclick={onGoals}><Icon name="goals" />Goals</button>
			<button type="button" class="button" onclick={onSettings}><Icon name="settings" />Settings</button>
		</div>
		{#if onInstall}<button type="button" class="button button--quiet" onclick={onInstall}><Icon name="install" />Install the game</button>{/if}
		<button type="button" class="title__version" aria-label="Version {APP_VERSION}" {@attach (line) => bindVersionDoor(line, APP_VERSION)}></button>
	</div>
</main>
