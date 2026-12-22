<script lang="ts" module>
	import type { Dish } from '../core/book.ts';

	const fileName = (dish: Dish) => `${dish.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'dish'}.png`;
</script>

<script lang="ts">
	import { getDrawing } from '../app/drawings.ts';
	import { download, makePoster } from '../app/poster.ts';
	import Sheet from './Sheet.svelte';

	let { dish, onClose }: { dish: Dish; onClose: () => void } = $props();
	let poster = $state.raw<{ blob: Blob; url: string } | null>(null);
	let failed = $state(false);
	const current = $derived(dish);
	$effect(() => {
		const d = current;
		let url = '';
		let gone = false;
		void getDrawing(d.id)
			.then((strokes) => makePoster(d, strokes))
			.then((blob) => {
				if (gone) return;
				url = URL.createObjectURL(blob);
				poster = { blob, url };
			})
			.catch(() => !gone && (failed = true));
		return () => {
			gone = true;
			if (url) URL.revokeObjectURL(url);
		};
	});

	const file = $derived(poster && new File([poster.blob], fileName(dish), { type: 'image/png' }));
	const canShare = $derived(!!file && !!navigator.canShare?.({ files: [file] }));
</script>

<Sheet title="Dish poster" {onClose}>
	{#if poster}
		<img class="poster" src={poster.url} alt={`Poster of ${dish.name}`} />
	{:else}
		<p>{failed ? 'The poster could not be made on this device.' : 'Drawing the poster…'}</p>
	{/if}
	{#if poster && file}
		{@const shared = file}
		{@const saved = poster}
		<div class="row">
			{#if canShare}
				<button type="button" class="btn primary" onclick={() => void navigator.share({ files: [shared], title: dish.name }).catch(() => {})}>Share</button>
			{/if}
			<button type="button" class={canShare ? 'btn' : 'btn primary'} onclick={() => download(saved.blob, shared.name)}>Save image</button>
		</div>
	{/if}
</Sheet>
