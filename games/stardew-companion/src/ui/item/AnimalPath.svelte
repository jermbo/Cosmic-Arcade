<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { Animal, Item } from '../../core/types.ts';
	import { link } from '../../state/route.svelte.ts';
	import { costText, givesText, grownText, homeText, withArticle } from '../animal-text.ts';
	import PathPanel from './PathPanel.svelte';
	import type { Step } from './PathPanel.svelte';

	/** The way from an animal to one thing that it gives. */
	let { animal, item, children }: { animal: Animal; item: Item; children?: Snippet } = $props();

	const steps: Step[] = $derived([
		{ animal, name: animal.name, lines: [costText(animal)], href: link('animal', animal.id) },
		{ icon: 'hourglass', name: givesText(animal), lines: [grownText(animal)] },
		{ item, name: item.name, lines: [animal.needsFriendship.includes(item.id) ? 'When it likes you' : undefined] },
	]);
</script>

<PathPanel title="From {withArticle(animal.name)}" {steps}>
	<p class="soft small">{homeText(animal)}.</p>
	{@render children?.()}
</PathPanel>
