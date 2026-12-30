<script lang="ts">
	import { thingsFrom } from '../../core/animals.ts';
	import type { Animal } from '../../core/types.ts';
	import { link } from '../../state/route.svelte.ts';
	import AnimalPicture from './AnimalPicture.svelte';
	import PictureRow from './PictureRow.svelte';

	let { animal, words }: { animal: Animal; words?: string } = $props();
	const gives = $derived(thingsFrom(animal).map((item) => item.name).join(', '));
</script>

<PictureRow href={link('animal', animal.id)} name={animal.name} {words} detail="Gives {gives}">
	{#snippet picture()}<AnimalPicture {animal} />{/snippet}
</PictureRow>
