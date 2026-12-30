<script lang="ts">
	import { animalById, eggOf, produceOf, thingsFrom } from '../../core/animals.ts';
	import { homeOf } from '../../core/buildings.ts';
	import { fansOf, wikiUrl } from '../../core/data.ts';
	import type { Way } from '../../core/goods.ts';
	import { skillsFor } from '../../core/skills.ts';
	import type { Animal } from '../../core/types.ts';
	import { link } from '../../state/route.svelte.ts';
	import { store } from '../../state/save.svelte.ts';
	import { costText, givesText, grownText, isTopBuilding } from '../animal-text.ts';
	import PathPanel from '../item/PathPanel.svelte';
	import type { Step } from '../item/PathPanel.svelte';
	import SkillChips from '../item/SkillChips.svelte';
	import { skillNote } from '../item/worth-text.ts';
	import AnimalPicture from '../parts/AnimalPicture.svelte';
	import ItemRow from '../parts/ItemRow.svelte';
	import PageHead from '../parts/PageHead.svelte';
	import RowList from '../parts/RowList.svelte';
	import { goldText } from '../season/plan-text.ts';

	/** The page of a farm animal: what it costs, what it gives and what that becomes. */
	let { id }: { id: string } = $props();

	const animal = $derived(animalById.get(id));
	const things = $derived(animal ? produceOf(animal, store.plan.skills).map((thing) => ({ ...thing, lovers: loversOf(thing.item.id) })) : []);
	const skills = $derived(skillsFor(things.flatMap(({ ways }) => ways.map((way) => way.item))));

	const loversOf = (id: string) => fansOf(id).loves.map((villager) => villager.name).join(', ');

	/** "Mayonnaise from it: 3 for 855g". */
	const bestText = ({ item, makes, gold }: Way) => `${item.name} from it: ${makes > 1 ? `${makes} for ` : ''}${goldText(gold)}`;

	function listSteps(shown: Animal): Step[] {
		const egg = eggOf(shown);
		const isFromEgg = shown.price === null && egg !== undefined;
		const usual = thingsFrom(shown).find((item) => !shown.needsFriendship.includes(item.id))!;
		return [
			{ animal: isFromEgg ? undefined : shown, item: isFromEgg ? egg : undefined, name: isFromEgg ? egg.name : shown.name, lines: [isFromEgg ? 'Hatch it' : costText(shown)], href: isFromEgg ? link('item', egg.id) : undefined },
			{ building: homeOf(shown), name: shown.building, lines: [isTopBuilding(shown) ? undefined : 'or better', grownText(shown)], href: link('building', homeOf(shown).id) },
			{ item: usual, name: givesText(shown), lines: [usual.name] },
		];
	}
</script>

{#if !animal}
	<PageHead title="This animal is not here"><p class="soft">The link may be old. Try a search.</p></PageHead>
{:else}
	<div class="stack">
		<PageHead title={animal.name}>
			{#snippet picture()}<span class="animal__slot panel" data-part="picture"><AnimalPicture {animal} size="4rem" /></span>{/snippet}
			<p class="soft">Farm animal</p>
		</PageHead>

		<div class="grid">
			<PathPanel title="From the {animal.price === null ? 'egg' : 'ranch'} to your farm" steps={listSteps(animal)} />

			<section class="panel">
				<div class="animal__head">
					<h2>What it gives</h2>
					<SkillChips {skills} />
				</div>
				<div class="animal__things">
					<RowList entries={things} key={({ item }) => item.id}>
						{#snippet row({ item, gold, best, isForFriends, lovers })}
							<ItemRow {item}>
								<span>Sells for <strong>{goldText(gold)}</strong></span>
								{#if best}<span>{bestText(best)}</span>{/if}
								{#if isForFriends}<span class="soft small">When it likes you</span>{/if}
								{#if lovers}<span class="animal__lovers small"><span class="visually-hidden">Loved by</span><span aria-hidden="true">♥</span> {lovers}</span>{/if}
							</ItemRow>
						{/snippet}
					</RowList>
				</div>
				<p class="soft small animal__foot">For normal quality. {skillNote(skills)}</p>
			</section>
		</div>

		<p><a class="button button--plain" href={wikiUrl(animal.name)} target="_blank" rel="noreferrer">Open on the wiki <span aria-hidden="true">↗</span></a></p>
	</div>
{/if}

<style>
	.animal__slot {
		flex: none;
		display: grid;
		place-items: center;
		width: 5rem;
		height: 5rem;
	}

	.animal__head {
		display: grid;
		gap: 0.5rem;
		padding: 0.9rem 1rem 0.8rem;
		border-bottom: 2px solid var(--line);
	}

	/* The section is the panel, so the list in it needs no frame. */
	.animal__things :global(.row-list) {
		margin: 0;
		box-shadow: none;
	}

	.animal__lovers {
		color: var(--heart);
		font-weight: 600;
	}

	.animal__foot {
		padding: 0.7rem 1rem 0.9rem;
		border-top: 2px solid var(--line);
	}
</style>
