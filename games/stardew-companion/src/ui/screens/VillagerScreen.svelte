<script lang="ts">
	import { getItems, universalGiftsFor, villagerById, wikiUrl } from '../../core/data.ts';
	import type { Item } from '../../core/types.ts';
	import Avatar from '../parts/Avatar.svelte';
	import Fold from '../parts/Fold.svelte';
	import ItemRow from '../parts/ItemRow.svelte';
	import PageHead from '../parts/PageHead.svelte';
	import PixelIcon from '../parts/PixelIcon.svelte';
	import RowList from '../parts/RowList.svelte';

	let { id }: { id: string } = $props();

	const villager = $derived(villagerById.get(id));
	const loves = $derived(getItems(villager?.loves ?? []));
	const likes = $derived(getItems(villager?.likes ?? []));
	const universal = $derived(villager ? universalGiftsFor(villager) : { loves: [], likes: [] });
	const keyOf = (item: Item) => item.id;
</script>

{#if !villager}
	<PageHead title="This villager is not here"><p class="soft">The link may be old.</p></PageHead>
{:else}
	<div class="stack">
		<PageHead title={villager.name}>
			{#snippet picture()}<span data-part="picture"><Avatar {villager} size="5rem" /></span>{/snippet}
			{#if villager.birthday}
				<p class="villager__birthday"><PixelIcon name={villager.birthday.season} size={20} /> <span>Birthday: <strong>{villager.birthday.season} {villager.birthday.day}</strong></span></p>
			{/if}
			<p class="soft">{villager.home ?? 'Home unknown'}{villager.canMarry ? ' • Can marry' : ''}</p>
		</PageHead>

		{#snippet row(item: Item)}<ItemRow {item} />{/snippet}
		<div class="grid">
			<Fold id="loves" title="Loves" count={loves.length}>
				{#snippet extra()}<span class="villager__heart" aria-hidden="true">♥</span>{/snippet}
				<RowList entries={loves} key={keyOf} {row} />
			</Fold>
			{#if likes.length > 0}
				<Fold id="likes" title="Likes" count={likes.length}><RowList entries={likes} key={keyOf} {row} /></Fold>
			{/if}
		</div>

		<Fold id="everyone" title="Almost everyone likes these" count={universal.loves.length + universal.likes.length} isOpen={false}>
			<p class="fold__note soft">More gifts that work for {villager.name}.</p>
			<h3 class="villager__more">Loves</h3>
			<div class="grid villager__items">{#each universal.loves as item (item.id)}{@render row(item)}{/each}</div>
			<h3 class="villager__more">Likes</h3>
			<div class="grid villager__items">{#each universal.likes as item (item.id)}{@render row(item)}{/each}</div>
		</Fold>

		<p><a class="button button--plain" href={wikiUrl(villager.name)} target="_blank" rel="noreferrer">Open on the wiki <span aria-hidden="true">↗</span></a></p>
	</div>
{/if}

<style>
	.villager__birthday {
		display: flex;
		align-items: center;
		gap: 0.4rem;
	}

	.villager__birthday strong {
		text-transform: capitalize;
	}

	.villager__heart {
		color: var(--heart);
	}

	.villager__more {
		padding: 0.9rem 0.9rem 0.5rem;
	}

	.villager__items {
		gap: 0;
	}
</style>
