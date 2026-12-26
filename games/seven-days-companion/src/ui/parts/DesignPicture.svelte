<script lang="ts">
	// The small 3D picture of a saved design. It is drawn after the page is there, so the list opens at once.
	import type { Design } from '../../engine/save.ts';
	import { thumbnailOf } from '../../scene/thumbnails.ts';
	import { settings } from '../../state/settings.svelte.ts';

	const { design }: { design: Design } = $props();
	let source = $state('');

	$effect(() => {
		const shown = design;
		const timer = setTimeout(() => {
			try {
				source = thumbnailOf(shown, settings.data);
			} catch {
				// A browser with no 3D shows the card without a picture.
			}
		});
		return () => clearTimeout(timer);
	});
</script>

<div class="picture">{#if source}<img src={source} alt="" width="480" height="340" />{/if}</div>

<style>
	.picture {
		aspect-ratio: 48 / 34;
	}

	.picture img {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
</style>
