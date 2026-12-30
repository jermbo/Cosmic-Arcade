<script lang="ts">
	import { paintAnimal } from '../../art/animals.ts';
	import type { Animal } from '../../core/types.ts';
	import PaintedPicture from './PaintedPicture.svelte';

	let { animal, size = '2rem' }: { animal: Animal; size?: string } = $props();
</script>

<PaintedPicture shapes={paintAnimal(animal.id)} {size} />
