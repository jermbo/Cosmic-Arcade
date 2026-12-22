<!-- Suits, boards, relics and power-ups. The hero runs next to it and shows what you tap. -->
<script lang="ts">
	import { buyGear, buyUpgrade, type SaveData, upgradePrice } from '../app/save.ts';
	import { BOARDS, type GearKind, outfitOf, type Outfit, RELICS, SUITS } from '../core/gear.ts';
	import { POWERS, type PowerInfo } from '../core/powers.ts';
	import type { WorldId } from '../core/types.ts';
	import { sound } from '../sound/sound.ts';
	import Icon from './Icon.svelte';
	import Swatch from './Swatch.svelte';

	type Tab = GearKind | 'powers';
	const TABS: readonly { id: Tab; name: string }[] = [
		{ id: 'suit', name: 'Suits' }, { id: 'board', name: 'Boards' }, { id: 'relic', name: 'Relics' }, { id: 'powers', name: 'Power-ups' },
	];
	const GEAR = { suit: SUITS, board: BOARDS, relic: RELICS };

	interface Props {
		data: SaveData;
		onSave: (data: SaveData) => void;
		onTry: (outfit: Outfit) => void;
		onWorld: (world: WorldId) => void;
		onBack: () => void;
	}
	let { data, onSave, onTry, onWorld, onBack }: Props = $props();
	let tab = $state<Tab>('suit');
	/** The thing that the hero tries on. It is not bought yet. */
	let tried = $state<string | null>(null);

	const items = $derived(tab === 'powers' ? [] : GEAR[tab]);
	const triedItem = $derived(items.find((item) => item.id === tried));
	const shownId = $derived(tried ?? (tab === 'powers' ? '' : data.worn[tab]));

	function openTab(next: Tab) {
		sound.cue('tap');
		tab = next;
		tried = null;
		onTry(outfitOf(data.worn));
		if (next === 'board') onWorld('ring');
		if (next === 'relic') onWorld('temple');
	}

	function pick(id: string) {
		if (tab === 'powers') return;
		sound.cue('tap');
		const worn = { ...data.worn, [tab]: id };
		onTry(outfitOf(worn));
		if (!data.owned.includes(id)) return void (tried = id);
		tried = null;
		onSave({ ...data, worn });
	}

	function buy() {
		if (!triedItem || tab === 'powers' || data.shards < triedItem.price) return;
		sound.cue('buy');
		const bought = buyGear(data, triedItem.id, triedItem.price);
		onSave({ ...bought, worn: { ...bought.worn, [tab]: triedItem.id } });
		tried = null;
	}

	function upgrade(power: PowerInfo) {
		const next = buyUpgrade(data, power.id);
		if (next === data) return;
		sound.cue('buy');
		onSave(next);
	}

	const strengthText = ({ unit, strength }: PowerInfo, level: number) =>
		unit === 'seconds' ? `${strength[level]} s` : `${strength[level]} ${strength[level] === 1 ? 'hit' : 'hits'}`;
	const missing = (price: number) => (price - data.shards).toLocaleString('en');
</script>

<main class="locker" data-layer="true">
	<header class="locker__head">
		<button type="button" class="icon-button" onclick={onBack} aria-label="Back"><Icon name="back" /></button>
		<h1>Locker</h1>
		<span class="purse"><Icon name="shard" />{data.shards.toLocaleString('en')}</span>
	</header>

	<section class="locker__panel">
		<div class="tabs" role="group" aria-label="Kind">
			{#each TABS as { id, name } (id)}<button type="button" class="tab" aria-pressed={tab === id} onclick={() => openTab(id)}>{name}</button>{/each}
		</div>

		{#if tab === 'powers'}
			<ul class="upgrades">
				{#each POWERS as power (power.id)}
					{const level = $derived(data.powers[power.id])}
					{const price = $derived(upgradePrice(data, power.id))}
					<li class="upgrade" data-power={power.id}>
						<Icon name={power.id} />
						<div class="upgrade__text">
							<strong>{power.name}</strong>
							<span>{power.about}</span>
							<span class="upgrade__strength">{strengthText(power, level)}{#if price !== null}{` → ${strengthText(power, level + 1)}`}{/if}</span>
						</div>
						{#if price === null}<span class="upgrade__full">Full</span>
						{:else}<button type="button" class="button button--small" disabled={data.shards < price} onclick={() => upgrade(power)}><Icon name="shard" />{price}</button>{/if}
					</li>
				{/each}
			</ul>
		{:else}
			<div class="gear-list">
				{#each items as item (item.id)}
					{const isOwned = $derived(data.owned.includes(item.id))}
					<button type="button" class="gear" aria-pressed={shownId === item.id} onclick={() => pick(item.id)}>
						<Swatch gear={item} />
						<span class="gear__name">{item.name}</span>
						<span class="gear__state">
							{#if data.worn[tab] === item.id}In use{:else if isOwned}Yours{:else}<Icon name="shard" />{item.price}{/if}
						</span>
					</button>
				{/each}
			</div>
			{#if triedItem}
				<button type="button" class="button button--main" disabled={data.shards < triedItem.price} onclick={buy}>
					{data.shards < triedItem.price ? `${missing(triedItem.price)} more shards to go` : `Get ${triedItem.name}`}
				</button>
			{/if}
		{/if}
	</section>
</main>
