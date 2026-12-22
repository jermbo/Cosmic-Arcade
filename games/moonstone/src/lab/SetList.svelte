<!-- Places or sets, as cards. A tap uses one in the whole game and plays it. The star says "this could be an unlock". -->
<script lang="ts" generics="Item extends { id: string; name: string; text: string }">
	import { feel, toggleLiked } from '../feel/feel.svelte.ts';

	let { items, isOn, onUse }: { items: Item[]; isOn: (item: Item) => boolean; onUse: (item: Item) => void } = $props();
</script>

<ul class="lab-sets">
	{#each items as item (item.id)}
		{@const on = isOn(item)}
		{@const isLiked = feel.liked.includes(item.id)}
		<li>
			<button type="button" class="lab-set" class:on aria-pressed={on} onclick={() => onUse(item)}>
				<b>{item.name}</b>
				<span>{item.text}</span>
			</button>
			<button type="button" class="lab-like" aria-pressed={isLiked} aria-label="Keep {item.name}" onclick={() => toggleLiked(item.id)}>
				<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M 12 3.5 L 14.6 9 L 20.6 9.7 L 16.2 13.8 L 17.4 19.8 L 12 16.8 L 6.6 19.8 L 7.8 13.8 L 3.4 9.7 L 9.4 9 Z" /></svg>
			</button>
		</li>
	{/each}
</ul>
