<script lang="ts">
	import { paintFace } from '../../art/faces.ts';
	import { ownVillagerPictures } from '../../art/own-pictures.ts';
	import type { Villager } from '../../core/types.ts';
	import PaintedPicture from './PaintedPicture.svelte';

	let { villager, size = '2.5rem' }: { villager: Villager; size?: string } = $props();
</script>

<!-- A face, on the color of the season they were born in. -->
<span class="avatar" aria-hidden="true" style:--size={size} style:--tone="var(--{villager.birthday?.season ?? 'spring'})">
	<PaintedPicture shapes={paintFace(villager.id)} own={ownVillagerPictures.get(villager.id)} size="100%" />
</span>

<style>
	/* The frame is a line inside the box, so the face gets the box without 2px on each side. */
	.avatar {
		flex: none;
		display: block;
		width: var(--size);
		height: var(--size);
		padding: 2px 2px 0;
		overflow: hidden;
		background: var(--tone);
		box-shadow: inset 0 0 0 2px #2b1a12;
	}
</style>
