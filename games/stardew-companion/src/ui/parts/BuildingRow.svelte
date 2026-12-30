<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { Building } from '../../core/types.ts';
	import { link } from '../../state/route.svelte.ts';
	import Materials from '../craft/Materials.svelte';
	import { buildingNote } from '../craft/recipe-text.ts';
	import BuildingPicture from './BuildingPicture.svelte';
	import PictureRow from './PictureRow.svelte';

	/** A building with what it is good for and what it takes. `children` take the place of the two. */
	let { building, words, children }: { building: Building; words?: string; children?: Snippet } = $props();
</script>

<PictureRow href={link('building', building.id)} name={building.name} {words}>
	{#snippet picture()}<BuildingPicture {building} />{/snippet}
	{#if children}
		{@render children()}
	{:else}
		<span class="soft small">{buildingNote(building)}</span>
		<Materials price={building.price} materials={building.materials} />
	{/if}
</PictureRow>
