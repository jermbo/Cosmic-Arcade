<script lang="ts">
	import { getItems, universalGiftsFor, villagerById, wikiUrl } from '../../core/data.ts';
	import type { Item } from '../../core/types.ts';
	import Avatar from '../parts/Avatar.svelte';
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
			{#snippet picture()}<span data-morph="villager/{villager.id}"><Avatar {villager} size="5rem" /></span>{/snippet}
			{#if villager.birthday}
				<p class="villager__birthday"><PixelIcon name={villager.birthday.season} size={20} /> <span>Birthday: <strong>{villager.birthday.season} {villager.birthday.day}</strong></span></p>
			{/if}
			<p class="soft">{villager.home ?? 'Home unknown'}{villager.canMarry ? ' • Can marry' : ''}</p>
		</PageHead>

		<div class="grid">
			<section class="villager__part">
				<h2><span class="villager__heart" aria-hidden="true">♥</span> Loves</h2>
				<RowList entries={loves} key={keyOf}>{#snippet row(item)}<ItemRow {item} />{/snippet}</RowList>
			</section>
			{#if likes.length > 0}
				<section class="villager__part">
					<h2>Likes</h2>
					<RowList entries={likes} key={keyOf}>{#snippet row(item)}<ItemRow {item} />{/snippet}</RowList>
				</section>
			{/if}
		</div>

		<details class="panel villager__universal">
			<summary class="villager__summary">
				<span><strong>Almost everyone likes these</strong><br /><span class="soft small">{universal.loves.length + universal.likes.length} more gifts that work for {villager.name}</span></span>
			</summary>
			<div class="villager__more">
				<h3>Loves</h3>
				<div class="grid villager__items">{#each universal.loves as item (item.id)}<ItemRow {item} />{/each}</div>
				<h3>Likes</h3>
				<div class="grid villager__items">{#each universal.likes as item (item.id)}<ItemRow {item} />{/each}</div>
			</div>
		</details>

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

	.villager__part {
		display: grid;
		gap: 0.6rem;
	}

	.villager__heart {
		color: var(--heart);
	}

	.villager__summary {
		display: flex;
		align-items: center;
		min-height: 3.75rem;
		padding: 0.6rem 1rem;
		cursor: pointer;
	}

	.villager__summary::before {
		content: '▸';
		margin-inline-end: 0.75rem;
	}

	.villager__universal[open] .villager__summary::before {
		content: '▾';
	}

	.villager__summary::-webkit-details-marker {
		display: none;
	}

	.villager__more {
		padding: 0.25rem 0 0.75rem;
	}

	.villager__more h3 {
		padding: 0.5rem 1rem;
	}

	.villager__items {
		gap: 0;
	}
</style>
